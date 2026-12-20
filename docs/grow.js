/* grow.js - the maths behind the Grow page (role map, cheapest path to a goal role), in one place so the page and the tests
 * use the same rules. Everything comes from the NOC library (docs/noc/noc_library.lite.json, OaSIS 2025):
 *
 *   The map. Each of the 900 OaSIS occupation profiles is a point. A move from one to another exists only when the government's
 *   own descriptions link them, in one of four ways (strongest first):
 *     1. supervises  - a supervisor's description names the workers it supervises ("supervise the activities of workers in the
 *                      following unit groups: Retail salespersons (64.100), Cashiers (65.100)...") -> worker to supervisor;
 *     2. experience  - an occupation's employment requirements ask for "experience as a dispatcher, production clerk..." -> that
 *                      job to this occupation (more of them once docs/noc/career_links.json is built, see noc_library/career_links.py);
 *     3. next level  - the same field (first digit of the NOC code), one to three levels of training up (second digit, TEER),
 *                      and a word of the name in common ("Licensed practical NURSES" -> "Registered NURSES");
 *     4. similar     - OaSIS lists it as a similar occupation, at about the same level (at most one TEER apart). Both ways.
 *
 *   The cost of a move = 4 (a move takes time, so fewer steps are better)
 *                       + the kind of link (0 for supervises and experience, 1 for next level, 5 for similar: a side step)
 *                       + the skill points to gain: for each OaSIS skill of the new occupation, how far its rating (1-5) is above
 *                         the old one (a skill not listed counts as 2, since OaSIS lists only ratings of 3 and more)
 *                       + 3 per level of education more.
 *   The cheapest path is the one with the lowest total cost (Dijkstra's algorithm, exact). Skill points to gain only count what is
 *   new on each step, so the total is how much there is to learn on the way.
 *
 * This is a guide, not a forecast: the links say a move is common, not that it is guaranteed. Every step says which link it uses.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Grow = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const COST = { move: 4, supervises: 0, experience: 0, ladder: 1, similar: 5, edu: 3 };
  const KIND_TEXT = {
    supervises: "supervises the job before it",
    experience: "asks for experience in the job before it",
    ladder: "same field, next level of training",
    similar: "similar occupation, about the same level"
  };
  const UNLISTED = 2;   // OaSIS lists skills rated 3 to 5 only
  const GENERIC = new Set(("and or of the in other related occupations occupation workers worker managers manager supervisors supervisor " +
    "technicians technician technologists technologist assistants assistant officers officer specialists specialist professionals professional " +
    "services service general senior trades operators operator clerks clerk agents agent associates associate helpers helper labourers labourer " +
    "except including").split(" "));

  const teer = (code) => +code[1];
  const field = (code) => code[0];
  const nameWords = (p) => new Set((p.name.en.toLowerCase().match(/[a-z]+/g) || [])
    .filter((w) => w.length > 3 && !GENERIC.has(w)).map((w) => (w.endsWith("s") ? w.slice(0, -1) : w)));
  const ratings = (p) => { const r = {}; for (const s of p.skills || []) r[s.en] = s.rating; return r; };
  const eduOf = (p) => (p.requirements && p.requirements.education && p.requirements.education.level) || null;

  /* the map: { profiles, edges: Map(code -> Map(code -> kind)), counts } */
  function build(lib, { titleToNoc = null, careerLinks = null } = {}) {
    const P = lib.profiles, N = lib.nocs, edges = new Map(), counts = { supervises: 0, experience: 0, ladder: 0, similar: 0 };
    for (const c of Object.keys(P)) edges.set(c, new Map());
    const add = (a, b, kind) => {
      if (!P[a] || !P[b] || a === b || a.slice(0, 5) === b.slice(0, 5)) return;
      const m = edges.get(a);
      if (m.has(b)) return;
      m.set(b, kind); counts[kind]++;
    };
    const profilesOf = (noc) => (N[noc] ? N[noc].profiles : []);

    // 1. supervisors name the groups or the jobs they supervise
    const nocList = Object.keys(N);
    for (const [c, p] of Object.entries(P)) {
      const lead = (p.lead && p.lead.en) || "";
      if (!/supervis|oversee/i.test(lead)) continue;
      const groups = new Set();
      for (const m of lead.matchAll(/\((\d{2})\.(\d{2,3})\)/g)) groups.add(m[1] + m[2]);
      for (const m of lead.matchAll(/(?:unit group|minor group|sub-major group|major group)s?\s+(\d{3,5})/g)) groups.add(m[1]);
      for (const m of lead.matchAll(/\((\d{5})\)/g)) groups.add(m[1]);
      const found = new Set();
      for (const gp of groups) for (const n of nocList) if (n.startsWith(gp)) found.add(n);
      const named = lead.match(/activities of ([^.]+)/);
      if (named && !groups.size && titleToNoc) {
        for (let j of named[1].split(/,\s*|\s+and\s+|\s+or\s+/)) {
          j = j.trim().replace(/^(?:all |other |various )/, "");
          if (j.length > 3 && j.length < 50) { const n = titleToNoc(j); if (n) found.add(n); }
        }
      }
      for (const n of found) for (const w of profilesOf(n)) add(w, c, "supervises");
    }

    // 2. "experience as ..." in the education requirement (and in the full requirements, when career_links.json is there)
    if (titleToNoc) {
      for (const [c, p] of Object.entries(P)) {
        const t = (p.requirements && p.requirements.education && p.requirements.education.source_en) || "";
        for (const m of t.matchAll(/experience as (?:an? )?([^.;]+)/gi)) {
          const phrase = m[1].replace(/\b(?:is|are|may|usually|required|in (?:a|an|the|related)).*$/i, "");
          for (let j of phrase.split(/,\s*|\s+or\s+|\s+and\s+/)) {
            j = j.trim().replace(/^(?:an?|the)\s+/i, "");
            if (j.length > 2) { const n = titleToNoc(j, true); if (n) add(n, c, "experience"); }
          }
        }
      }
    }
    if (careerLinks && careerLinks.links) for (const l of careerLinks.links) add(l.from, l.to, "experience");

    // 3. next level in the same field, a word of the name in common
    const codes = Object.keys(P), words = new Map(codes.map((c) => [c, nameWords(P[c])]));
    for (const a of codes) {
      for (const b of codes) {
        const up = teer(a) - teer(b);
        if (field(a) !== field(b) || up < 1 || up > 3) continue;
        const wa = words.get(a);
        for (const w of words.get(b)) if (wa.has(w)) { add(a, b, "ladder"); break; }
      }
    }

    // 4. OaSIS similar occupations, at most one level apart, both ways
    for (const [c, p] of Object.entries(P)) {
      for (const s of p.similar || []) {
        if (!P[s.code] || Math.abs(teer(c) - teer(s.code)) > 1) continue;
        add(c, s.code, "similar"); add(s.code, c, "similar");
      }
    }
    return { lib, edges, counts, R: new Map(codes.map((c) => [c, ratings(P[c])])) };
  }

  /* what a move from a to b asks: the skills whose rating goes up, and the education levels more */
  function gap(G, a, b) {
    const ra = G.R.get(a), rb = G.R.get(b), P = G.lib.profiles, skills = [];
    let points = 0;
    for (const s of P[b].skills || []) {
      const from = ra[s.en] || UNLISTED, up = s.rating - from;
      if (up > 0) { points += up; skills.push({ en: s.en, fr: s.fr, from, to: s.rating }); }
    }
    skills.sort((x, y) => (y.to - y.from) - (x.to - x.from) || y.to - x.to);
    const ea = eduOf(P[a]), eb = eduOf(P[b]);
    const edu = ea && eb ? Math.max(0, eb - ea) : 0;
    return { points, skills, edu, eduFrom: P[a].requirements && P[a].requirements.education, eduTo: P[b].requirements && P[b].requirements.education };
  }

  function stepCost(G, a, b) {
    const kind = G.edges.get(a).get(b), g = gap(G, a, b);
    return { kind, cost: COST.move + COST[kind] + g.points + COST.edu * g.edu, gap: g };
  }

  /* the cheapest path from a to b (Dijkstra with a small binary heap), or null when the map has no way there */
  function cheapestPath(G, a, b) {
    if (!G.edges.has(a) || !G.edges.has(b)) return null;
    if (a === b) return { codes: [a], steps: [], total: 0, points: 0 };
    const dist = new Map([[a, 0]]), prev = new Map(), heap = [[0, a]];
    const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }
      return top;
    };
    const costs = new Map();
    const cost = (u, v) => { const k = u + ">" + v; let c = costs.get(k); if (c === undefined) { c = stepCost(G, u, v).cost; costs.set(k, c); } return c; };
    while (heap.length) {
      const [d, u] = pop();
      if (u === b) break;
      if (d > dist.get(u)) continue;
      for (const v of G.edges.get(u).keys()) {
        const nd = d + cost(u, v);
        if (nd < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, nd); prev.set(v, u); push([nd, v]); }
      }
    }
    if (!dist.has(b)) return null;
    const codes = [b];
    while (codes[codes.length - 1] !== a) codes.push(prev.get(codes[codes.length - 1]));
    codes.reverse();
    const steps = codes.slice(1).map((c, i) => ({ from: codes[i], to: c, ...stepCost(G, codes[i], c) }));
    return { codes, steps, total: dist.get(b), points: steps.reduce((s, x) => s + x.gap.points, 0) };
  }

  /* the doors from one occupation: where its links lead, the moves up first (supervises, experience, next level), then the side
     steps (similar), cheapest first within each */
  function doors(G, a, max = 12) {
    if (!G.edges.has(a)) return [];
    const out = [];
    for (const [b, kind] of G.edges.get(a)) {
      const s = stepCost(G, a, b);
      out.push({ code: b, kind, cost: s.cost, points: s.gap.points, edu: s.gap.edu, up: kind !== "similar" });
    }
    out.sort((x, y) => (y.up - x.up) || x.cost - y.cost);   // the moves up (supervises, experience, next level) first
    return out.slice(0, max);
  }

  /* a full-time year from an hourly wage: 2,080 hours (40 hours x 52 weeks) */
  const yearly = (w) => (!w || w.median == null ? null : w.per === "hour" ? w.median * 2080 : w.median);

  return { COST, KIND_TEXT, UNLISTED, build, gap, stepCost, cheapestPath, doors, yearly, teer, field };
});

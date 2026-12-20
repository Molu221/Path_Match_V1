// Collects postings located anywhere in Canada, in every field (each saved with its province), from free sources and writes docs/jobs.json
// (one short record per posting) and docs/d/00.json ... 63.json (the full text of each posting, read by the page only when a card is opened).
// Sources (all free, none needs a login):
//   open feeds of Job Bank Canada and The Muse; Workable's job search (jobs.workable.com); Workday career sites (the public JSON behind the career page);
//   public job boards of Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Recruitee, Breezy, BambooHR, Personio, Teamtailor;
//   any career page that publishes schema.org JobPosting data; Adzuna, Jooble and Careerjet when their free key is set.
// Sites that forbid or block automated reading (LinkedIn, Indeed, Glassdoor, Monster, ZipRecruiter, Talent.com) are not read.
// No dependencies. Node 20+.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadJobMeta, loadMatcher, loadSkills } from "./umd.mjs";
import * as nocLib from "../docs/noc/noc_library.js";
import * as openData from "./jobbank_open.mjs";
import { stripBoilerplate } from "./boilerplate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "docs", "jobs.json");
const OUT_TEXT = path.join(ROOT, "docs", "d");     // the posting texts, in 64 files (see writeOutput)

export const AREA = /montr[eé]al|laval\b|longueuil|brossard|dorval|saint[- ]laurent|st[- ]laurent|pointe[- ]claire|sainte?[- ]anne[- ]de[- ]bellevue|boucherville|saint[- ]hubert|st[- ]hubert|vaudreuil|terrebonne|mirabel|varennes|candiac|la prairie|saint[- ]bruno|kirkland|lachine|anjou|westmount|verdun|mont[- ]royal|mount royal|saint[- ]eustache|repentigny|blainville|dollard|beaconsfield|pierrefonds|lasalle|ahuntsic|greater montr/i;
// There is no list of wanted job titles: a posting is kept when it is located in Canada, whatever the field.

/* ---------- where in Canada: the province of a location text, or "" when the place is not in Canada ---------- */
/* Names are matched on the lower-case, accent-free text. Two-letter codes (QC, ON...) are matched on the original text, upper case only,
   and the codes that other countries use too (NL Netherlands, SK Slovakia, PE Peru, NT Australia, YT Mayotte) need the word Canada beside them. */
const PROV_NAME = [
  ["QC", AREA, /\bquebec\b|\bgatineau\b|\bsherbrooke\b|\btrois[- ]rivieres\b|\bsaguenay\b|\blevis\b|\bdrummondville\b|\bgranby\b|\bsaint[- ]jerome\b|\brimouski\b|\bchicoutimi\b|\bshawinigan\b|\bjoliette\b|\bsaint[- ]jean[- ]sur[- ]richelieu\b|\bchateauguay\b|\bmascouche\b|\bvictoriaville\b|\brouyn[- ]noranda\b|\bval[- ]d'or\b|\bbaie[- ]comeau\b|\bsept[- ]iles\b|\bthetford mines\b|\bshawinigan\b|\briviere[- ]du[- ]loup\b|\bmagog\b|\bcowansville\b|\bsalaberry[- ]de[- ]valleyfield\b|\bsorel[- ]tracy\b|\bsaint[- ]hyacinthe\b|\bsainte[- ]therese\b|\bsaint[- ]lazare\b|\bsaint[- ]georges\b|\balma\b,? (qc|quebec)/],
  ["ON", /\bontario\b|\btoronto\b|\bottawa\b|\bmississauga\b|\bbrampton\b|\bmarkham\b|\bvaughan\b|\bkitchener\b|\brichmond hill\b|\bscarborough\b|\betobicoke\b|\bnorth york\b|\bguelph\b|\boshawa\b|\boakville\b|\bpickering\b|\bgreater toronto\b|\bbarrie\b|\bbrantford\b|\bst\.? catharines\b|\bthunder bay\b|\bbelleville\b|\bsarnia\b|\borillia\b|\bnewmarket\b|\bajax\b|\bwhitby\b|\bcaledon\b|\bstoney creek\b|\bancaster\b|\bwoodbridge\b|\bthornhill\b|\bstouffville\b|\bgeorgetown\b|\bowen sound\b|\bnorth bay\b|\btimmins\b|\bsault ste\.? marie\b|\bkenora\b|\bcobourg\b|\bwelland\b|\bfort erie\b|\bmuskoka\b|\bniagara[- ]on[- ]the[- ]lake\b|\bburlington, on\b/],
  ["BC", /\bbritish columbia\b|\bcolombie[- ]britannique\b|\bvancouver\b|\bburnaby\b|\bkelowna\b|\bcoquitlam\b|\babbotsford\b|\bnanaimo\b|\bkamloops\b|\bprince george\b|\bpenticton\b|\bchilliwack\b|\bmaple ridge\b|\bport coquitlam\b|\bnew westminster\b|\bnorth vancouver\b|\bwest vancouver\b|\bwhite rock\b|\bsquamish\b|\bwhistler\b|\bcourtenay\b|\bcampbell river\b|\bsalmon arm\b|\bcranbrook\b|\bwilliams lake\b|\blangford\b|\bsaanich\b|\bport moody\b|\bpitt meadows\b|\bsurrey, bc\b/],
  ["AB", /\balberta\b|\bcalgary\b|\bedmonton\b|\bred deer\b|\blethbridge\b|\bfort mcmurray\b|\bairdrie\b|\bst\.? albert\b|\bgrande prairie\b|\bmedicine hat\b|\bspruce grove\b|\bcamrose\b|\bcochrane\b|\bokotoks\b|\bleduc\b|\bbanff\b|\bcanmore\b|\bfort saskatchewan\b|\bsherwood park\b|\bstrathcona\b/],
  ["SK", /\bsaskatchewan\b|\bsaskatoon\b|\bmoose jaw\b|\bprince albert\b|\bswift current\b|\byorkton\b|\bestevan\b|\bnorth battleford\b/],
  ["MB", /\bmanitoba\b|\bwinnipeg\b|\bsteinbach\b|\bportage la prairie\b|\bwinkler\b/],
  ["NB", /\bnew brunswick\b|\bnouveau[- ]brunswick\b|\bfredericton\b|\bmoncton\b|\bmiramichi\b|\bedmundston\b|\bdieppe\b|\briverview\b|\bsaint john, nb\b/],
  ["NS", /\bnova scotia\b|\bnouvelle[- ]ecosse\b|\bhalifax\b|\btruro\b|\bnew glasgow\b|\bkentville\b|\bantigonish\b|\bcape breton\b|\bdartmouth\b|\bsydney, ns\b/],
  ["PE", /\bprince edward island\b|\bile[- ]du[- ]prince[- ]edouard\b|\bcharlottetown\b|\bsummerside\b/],
  ["NL", /\bnewfoundland\b|\bterre[- ]neuve\b|\blabrador\b|\bcorner brook\b|\bmount pearl\b|\bst\.? john['’]s\b|\bgrand falls\b/],
  ["YT", /\byukon\b|\bwhitehorse\b/],
  ["NT", /\bnorthwest territories\b|\bterritoires du nord[- ]ouest\b|\byellowknife\b/],
  ["NU", /\bnunavut\b|\biqaluit\b/],
];
/* places that other countries share (Hamilton NZ, Surrey UK, Sydney AU...): used only when the text also says Canada */
const PROV_NAME_CA = [
  ["ON", /\bhamilton\b|\bkingston\b|\blondon\b|\bwindsor\b|\bcambridge\b|\bwaterloo\b|\bsudbury\b|\bpeterborough\b|\bcornwall\b|\bstratford\b|\bniagara\b|\baurora\b|\bmilton\b|\bconcord\b|\bburlington\b|\bnorth york\b/],
  ["BC", /\bvictoria\b|\bsurrey\b|\brichmond\b|\bdelta\b|\blangley\b|\bnelson\b|\bcomox\b/],
  ["AB", /\blloydminster\b/],
  ["SK", /\bregina\b/],
  ["MB", /\bbrandon\b|\bthompson\b|\bselkirk\b/],
  ["NB", /\bsaint john\b|\bbathurst\b/],
  ["NS", /\bsydney\b|\bbridgewater\b|\byarmouth\b/],
  ["PE", /\bstratford\b/],
];
const PROV_CODE = /(?:^|[\s,(\/])(QC|ON|BC|AB|SK|MB|NB|NS|PE|PEI|NL|YT|NT|NU)(?=$|[\s,)\/.])/g;
const CODE_ALSO_ELSEWHERE = new Set(["SK", "PE", "NL", "NT", "YT"]);
const NOT_CANADA = /ontario,?\s*(ca\b|california)|vancouver,?\s*(wa\b|washington)/i;   // cities with a US namesake
export function provinceOf(loc) {
  const raw = String(loc || "");
  if (!raw.trim() || NOT_CANADA.test(raw)) return "";
  const u = raw.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();   // accent-free, case kept (for the codes)
  const t = u.toLowerCase();
  const canada = /\bcanada\b|\bcanadian\b|\bcanadien/.test(t);
  if (!canada && /\b(france|belgium|belgique|suisse|switzerland|luxembourg|morocco|maroc|tunisia|tunisie|algeria|algerie|senegal)\b/.test(t)) return "";   // Anjou, Verdun, Saint-Laurent also exist there
  let best = "", at = Infinity;                          // with several places ("Toronto / Montreal") the first one named wins
  const see = (code, i) => { if (i >= 0 && i < at) { best = code; at = i; } };
  for (const [code, ...res] of PROV_NAME) for (const re of res) see(code, t.search(re));
  for (const m of u.matchAll(PROV_CODE)) {
    const code = m[1] === "PEI" ? "PE" : m[1];
    if (!CODE_ALSO_ELSEWHERE.has(code) || canada) see(code, m.index);
  }
  if (!best && canada) for (const [code, re] of PROV_NAME_CA) see(code, t.search(re));
  if (best) return best;
  if (canada) return /remote|teletravail|telework|telecommut|a distance|work from home|anywhere/.test(t) ? "Remote – Canada" : "Canada";
  return "";
}
export const inCanada = (loc) => provinceOf(loc) !== "";

const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pretty = (slug) => slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const MAX_DESC = 30000;   // the whole posting: requirements often come after the first 7000 characters

const NAMED = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…", bull: "•" };
export function decode(s) {
  return String(s || "")
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => { const n = parseInt(h, 16); return n === 10 || n === 13 ? "\n" : n === 160 ? " " : n > 31 && n < 0x110000 ? String.fromCodePoint(n) : " "; })
    .replace(/&#(\d+);/g, (m, d) => { const n = +d; return n === 10 || n === 13 ? "\n" : n === 160 ? " " : n > 31 && n < 0x110000 ? String.fromCodePoint(n) : " "; })
    .replace(/&([a-z]+);/gi, (m, name) => (name.toLowerCase() in NAMED ? NAMED[name.toLowerCase()] : m));
}
export function stripHtml(s) {
  // Greenhouse returns escaped HTML, so decode first, then strip tags, then decode again.
  return decode(decode(s).replace(/<\s*(br|\/p|\/li|\/h\d|\/div)\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ")).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}
const hoursSince = (iso, nowMs) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, (nowMs - t) / 36e5) : null;
};
const typeFrom = (s) => {
  const t = norm(s);
  if (/\b(interns?|internships?|stages?|stagiaires?|co-?ops?|students?|etudiants?)\b/.test(t) && !/\b(early|late|growth|seed)[- ]stage\b|\bstage manager\b/.test(t)) return "Internship";
  if (/part[- ]?time|temps partiel/.test(t)) return "Part-time";
  if (/contract|contrat|temporary|temporaire/.test(t)) return "Contract";
  if (/full[- ]?time|temps plein|permanent/.test(t)) return "Full-time";
  return "";
};

const UA = "Mozilla/5.0 (compatible; path-match/1.0; +https://github.com/Molu221/Path_Match_V1)";
export async function fetchText(url, opts = {}) {
  const { headers, ...rest } = opts;
  const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { "User-Agent": UA, Accept: "application/json", ...(headers || {}) }, ...rest });
  if (!r.ok) {
    const e = new Error("HTTP " + r.status); e.status = r.status;
    const ra = Number(r.headers && r.headers.get && r.headers.get("retry-after"));
    if (ra > 0) e.retryAfter = ra;
    throw e;
  }
  return r.text();
}
/* one more try after a short wait, for the failures that are usually the network or a busy server and not a missing board:
   a timeout, a dropped connection, or an HTTP 5xx answer. Lever timed out or answered 500 on some boards in 6 of 21 runs (Oct 27 to Nov 14). */
export const transient = (e) => !!e && (e.name === "TimeoutError" || e.name === "AbortError" || /aborted|timeout|fetch failed|ECONNRESET|socket/i.test(String(e.message)) || (e.status >= 500 && e.status < 600));
export async function retryOnce(fn, waitMs = 4000) {
  try { return await fn(); }
  catch (e) { if (!transient(e)) throw e; await sleep(waitMs); return fn(); }
}
/* for a site that says "too many requests" (HTTP 429): wait as long as it asks (Retry-After), else 15 s then 30 s, and try again,
   at most twice. Workday answered 429 to 113 requests on Dec 18 and to most of its sites on Dec 20, 2026. */
export async function politely(fn, waits = [15000, 30000], sleepFn = sleep) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (i >= waits.length || !(e && (e.status === 429 || transient(e)))) throw e;
      await sleepFn(Math.min(60000, e.retryAfter ? e.retryAfter * 1000 : waits[i]));
    }
  }
}
export async function fetchJson(url, opts = {}) {
  const t = await fetchText(url, opts);
  try { return JSON.parse(t); }
  catch { const e = new Error("not JSON (the board does not exist or redirects to a web page)"); e.status = 404; throw e; }
}
export const postJson = (url, body, headers = {}) =>
  fetchJson(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", "Accept-Language": "en-US", ...headers }, body: JSON.stringify(body) });

const keep = (j) => !!j.title && inCanada(j.loc);

/* ---------- Greenhouse ---------- */
export async function greenhouse(slug, nowMs) {
  const d = await fetchJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
  return (d.jobs || []).map((x) => ({
    company: x.company_name || pretty(slug), title: x.title, loc: (x.location && x.location.name) || "",
    date: String(x.first_published || x.updated_at || "").slice(0, 10), ageH: hoursSince(x.first_published || x.updated_at, nowMs),
    type: typeFrom(x.title), sources: [{ src: "Greenhouse", url: x.absolute_url }], desc: stripHtml(x.content).slice(0, MAX_DESC),
  })).filter((j) => j.title && keep(j));
}
/* ---------- Lever ---------- */
export async function lever(slug, nowMs) {
  const d = await fetchJson(`https://api.lever.co/v0/postings/${slug}?mode=json`);
  return (Array.isArray(d) ? d : []).map((x) => {
    const c = x.categories || {};
    const loc = [c.location, ...(c.allLocations || [])].filter(Boolean).join(" / ");
    const lists = (x.lists || []).map((l) => l.text + ": " + stripHtml(l.content)).join("\n");
    return {
      company: pretty(slug), title: x.text, loc,
      date: x.createdAt ? new Date(x.createdAt).toISOString().slice(0, 10) : "", ageH: x.createdAt ? Math.max(0, (nowMs - x.createdAt) / 36e5) : null,
      type: typeFrom((c.commitment || "") + " " + x.text), sources: [{ src: "Lever", url: x.hostedUrl }],
      desc: ((x.descriptionPlain || stripHtml(x.description)) + "\n" + lists).slice(0, MAX_DESC),
    };
  }).filter((j) => j.title && keep(j));
}
/* ---------- Ashby ---------- */
export async function ashby(slug, nowMs) {
  const d = await fetchJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}?includeCompensation=false`);
  return (d.jobs || []).filter((x) => x.isListed !== false).map((x) => ({
    company: pretty(slug), title: x.title, loc: [x.location, ...((x.secondaryLocations || []).map((s) => s.location))].filter(Boolean).join(" / "),
    date: String(x.publishedAt || "").slice(0, 10), ageH: hoursSince(x.publishedAt, nowMs),
    type: typeFrom((x.employmentType || "") + " " + x.title), sources: [{ src: "Ashby", url: x.jobUrl }],
    desc: (x.descriptionPlain || stripHtml(x.descriptionHtml)).slice(0, MAX_DESC),
  })).filter((j) => j.title && keep(j));
}
/* ---------- SmartRecruiters ---------- */
export async function smartrecruiters(slug, nowMs) {
  const out = [];
  for (let off = 0; off < 300; off += 100) {
    const d = await fetchJson(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?limit=100&offset=${off}&country=ca`);
    const items = d.content || [];
    for (const x of items) {
      const l = x.location || {};
      const loc = [l.city, l.region, l.country].filter(Boolean).join(", ");
      if (!inCanada(loc)) continue;
      out.push({
        company: (x.company && x.company.name) || pretty(slug), title: x.name, loc,
        date: String(x.releasedDate || "").slice(0, 10), ageH: hoursSince(x.releasedDate, nowMs),
        type: typeFrom((x.typeOfEmployment && x.typeOfEmployment.label) + " " + x.name),
        sources: [{ src: "SmartRecruiters", url: `https://jobs.smartrecruiters.com/${slug}/${x.id}` }], desc: "", _ref: x.ref,
      });
    }
    if (items.length < 100) break;
  }
  for (const j of out.slice(0, 100)) {
    try {
      const det = await fetchJson(j._ref);
      const s = (det.jobAd && det.jobAd.sections) || {};
      j.desc = ["jobDescription", "qualifications", "additionalInformation"].map((k) => stripHtml(s[k] && s[k].text)).join("\n").slice(0, MAX_DESC);
    } catch {}
    delete j._ref;
  }
  out.forEach((j) => delete j._ref);
  return out;
}
/* ---------- Adzuna ---------- */
/* the main place (`where`, with `queries`) plus any `extraPlaces` ([{ where, queries? }], the main queries when none are given): the same search in more cities */
/* a query is a text (one page) or { q, pages } to read more than one page of a busy search */
export const queryOf = (q, dflt = 1) => (typeof q === "string" ? { q, pages: dflt } : { q: q.q, pages: q.pages || dflt });
export const placesOf = (cfg) => [{ where: cfg.where, queries: cfg.queries }, ...(cfg.extraPlaces || []).map((p) => ({ where: p.where, queries: p.queries || cfg.queries }))];
/* "All of Canada": searches with no city, by Adzuna category (or keyword, or province), for postings of the last day only, so each
   request brings new postings instead of the same ones again. Switched on in config/searches.json (adzuna.canada.enabled); with
   replaceCities the city searches above are skipped and the whole budget goes here. The plan comes from the Adzuna test
   (scripts/adzuna-test.mjs), which measures how many new postings each category has per day. */
export function adzunaCanadaRequests(cfg) {
  const c = cfg && cfg.canada;
  if (!c || !c.enabled) return [];
  const out = [];
  for (const s of c.searches || []) {
    const params = {};
    if (s.category) params.category = s.category;
    if (s.what) params.what = s.what;
    if (s.where) params.where = s.where;
    for (let page = 1; page <= (s.pages || 1); page++) out.push({ label: s.category || s.what || s.where || "all", page, params });
  }
  return out;
}
export async function adzuna(cfg, id, key, nowMs, log) {
  const out = [];
  let ok = 0, failed = 0;
  const toJob = (x) => ({
    company: (x.company && x.company.display_name) || "Unknown", title: x.title, loc: (x.location && x.location.display_name) || "",
    date: String(x.created || "").slice(0, 10), ageH: hoursSince(x.created, nowMs),
    type: x.contract_time === "part_time" ? "Part-time" : typeFrom(x.title + " " + (x.description || "")),
    sources: [{ src: "Adzuna", url: x.redirect_url }], desc: stripHtml(x.description).slice(0, MAX_DESC), partial: true,
  });
  const canada = adzunaCanadaRequests(cfg);
  const cities = canada.length && cfg.canada.replaceCities ? [] : placesOf(cfg);
  let queries = canada.length;
  for (const place of cities) for (const qi of place.queries) queries += queryOf(qi, cfg.pages || 1).pages;
  for (const r of canada) {
    const u = new URL(`https://api.adzuna.com/v1/api/jobs/${cfg.country}/search/${r.page}`);
    u.search = new URLSearchParams({ app_id: id, app_key: key, results_per_page: String(cfg.resultsPerPage), max_days_old: String(cfg.canada.maxDaysOld ?? 1), sort_by: "date", "content-type": "application/json", ...r.params }).toString();
    try { const d = await fetchJson(u.toString()); ok++; for (const x of d.results || []) out.push(toJob(x)); }
    catch (e) { failed++; log(`Adzuna Canada ${r.label} page ${r.page}: ${e.message}`); if (e.status === 401 || e.status === 403) return { jobs: out.filter((j) => j.title), ok, failed, queries, stop: e.message }; }
    await sleep(cfg.delayMs);
  }
  for (const place of cities) for (const qi of place.queries) {
    const { q, pages } = queryOf(qi, cfg.pages || 1);
    for (let page = 1; page <= pages; page++) {
      const u = new URL(`https://api.adzuna.com/v1/api/jobs/${cfg.country}/search/${page}`);
      u.search = new URLSearchParams({
        app_id: id, app_key: key, results_per_page: String(cfg.resultsPerPage), what: q, where: place.where,
        distance: String(cfg.distanceKm), max_days_old: String(cfg.maxDaysOld), sort_by: "date", "content-type": "application/json",
      }).toString();
      try {
        const d = await fetchJson(u.toString());
        ok++;
        for (const x of d.results || []) out.push(toJob(x));
        if ((d.results || []).length < cfg.resultsPerPage) break;
      } catch (e) { failed++; log(`Adzuna "${q}" in ${place.where} page ${page}: ${e.message}`); if (e.status === 401 || e.status === 403) return { jobs: out, ok, failed, queries, stop: e.message }; }
      await sleep(cfg.delayMs);
    }
  }
  return { jobs: out.filter((j) => j.title), ok, failed, queries };
}

/* ---------- helpers for the sources below ---------- */
const cut = (s) => String(s || "").slice(0, MAX_DESC);
const cdata = (s) => String(s || "").replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "");
const xmlGet = (block, tag) => { const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i").exec(block); return m ? cdata(m[1]).trim() : ""; };
const xmlAll = (xml, tag) => [...String(xml).matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "gi"))].map((m) => m[1]);
/* some feeds give the whole posting as one paragraph: put the usual headings on their own line so the page can tag Required / Task / Preferred */
export function breakHeadings(text) {
  if ((String(text).match(/\n/g) || []).length > 6) return text;
  return String(text).replace(/\s*\b(What You'?ll Be Doing|A Day in the Life|Preferred Qualifications|Minimum Qualifications|Requirements?|Requirments|Qualifications|Responsibilities|Nice to Have|Education|Skills|Duties|Exigences|Qualifications requises|Responsabilit[ée]s|Atouts?)\s*:\s*/gi, "\n$1\n");
}
/* schema.org JobPosting data that many career pages publish for Google for Jobs */
export function jsonLdJobs(html) {
  const out = [];
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(walk);
    const t = o["@type"];
    if (t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"))) out.push(o);
    if (o["@graph"]) walk(o["@graph"]);
  };
  for (const m of String(html).matchAll(/<script[^>]+application\/ld(?:\+|&#x2B;|&#43;|&plus;)json[^>]*>([\s\S]*?)<\/script>/gi)) {   // some sites write the plus sign as an entity
    try { walk(JSON.parse(m[1].trim())); } catch { /* not valid JSON: skip this block */ }
  }
  return out;
}
export function jobFromJsonLd(x, nowMs, srcName, pageUrl) {
  const locs = [].concat(x.jobLocation || []).map((l) => { const a = (l && l.address) || {}; return [a.addressLocality, a.addressRegion, typeof a.addressCountry === "string" ? a.addressCountry : (a.addressCountry && a.addressCountry.name)].filter(Boolean).join(", "); });
  const org = x.hiringOrganization;
  return {
    company: (org && (org.name || (typeof org === "string" && org))) || "", title: x.title || x.name || "", loc: locs.filter(Boolean).join(" / "),
    date: String(x.datePosted || "").slice(0, 10), ageH: hoursSince(x.datePosted, nowMs),
    type: typeFrom([].concat(x.employmentType || []).join(" ") + " " + (x.title || "")),
    sources: [{ src: srcName, url: x.url || pageUrl }], desc: cut(stripHtml(x.description)),
  };
}

/* ---------- Job Bank Canada (free, public; robots.txt asks for 5 seconds between requests) ---------- */
export function atomEntries(xml) {
  const out = [];
  for (const m of String(xml).matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1], link = (/<link[^>]*href="([^"]+)"/.exec(e) || [])[1] || "";
    const sum = cdata(xmlGet(e, "summary"));
    const field = (label) => { const x = new RegExp("<strong>" + label + ":</strong>\\s*([^<]*)", "i").exec(sum); return x ? decode(x[1]).trim() : ""; };
    out.push({ title: decode(xmlGet(e, "title")), url: link, id: (/jobposting\/(\d+)/.exec(link) || [])[1], updated: xmlGet(e, "updated"), loc: field("Location"), employer: field("Employer"), salary: field("Salary") });
  }
  return out;
}
export function jobbankDetail(html) {
  const pick = (re) => { const m = re.exec(html); return m ? stripHtml(m[1]).trim() : ""; };
  const srcTitle = pick(/<span class="orig-title-label">[\s\S]*?<\/span>\s*([^<]+)</);
  const nocTitle = pick(/<span property="title">\s*([^<]+?)\s*<\/span>/);
  const employer = pick(/property="hiringOrganization"[\s\S]*?<span property="name">\s*(?:<strong>)?\s*([^<]+?)\s*(?:<\/strong>)?\s*<\/span>/);
  const description = pick(/<span class="hidden" property="description">([\s\S]*?)<\/span>/);
  const ext = /<a[^>]+id="externalJobLink"[^>]+href="([^"]+)"[^>]*>[\s\S]*?<span class="job-source[^"]*"><\/span>\s*([^<]+?)\s*<span/.exec(html);
  const brief = (/<ul class="job-posting-brief[^"]*">([\s\S]*?)<\/ul>/.exec(html) || [])[1] || "";
  const summary = stripHtml(brief.replace(/<\/li>/g, "\n").replace(/<span class="wb-inv">([^<]*)<\/span>/g, "$1: ")).split("\n").map((l) => l.trim()).filter((l) => l && !/^Salary:\s*$/.test(l)).join("\n");
  // a direct posting keeps its requirements in separate blocks
  const req = [...html.matchAll(/<(?:div|section)[^>]*class="[^"]*job-posting-detail-requirements[^"]*"[^>]*>([\s\S]*?)<\/(?:div|section)>\s*(?=<(?:div|section)|$)/g)].map((m) => stripHtml(m[1].replace(/<\/(li|p|h\d)>/g, "\n"))).join("\n");
  return { title: srcTitle || nocTitle, nocTitle, employer, summary, description, req, partner: ext ? { url: decode(ext[1]), name: ext[2].trim() } : null };
}
/* an internship stays an internship even when the posting is part time; otherwise the "Terms of employment" line decides */
const jbType = (title, summary) => { const t = typeFrom(title); return t === "Internship" ? t : typeFrom(summary) || t; };
/* The feed gives at most 100 postings per search and has no second page, so the number of postings found is the number of different searches:
   keywords across the whole country, one search per province with no keyword, and the busiest keywords in each big city. */
export function jobbankSearches(cfg) {
  const out = [];
  for (const q of cfg.nationwide || []) out.push({ q, where: "" });
  for (const where of cfg.provinces || []) out.push({ q: "", where });
  const places = cfg.places && cfg.places.length ? cfg.places : cfg.where ? [cfg.where] : [];
  for (const q of cfg.queries || []) for (const where of places.length ? places : [""]) out.push({ q, where });
  return out;
}
export async function jobbank(cfg, nowMs, log, pause = sleep) {
  const base = "https://www.jobbank.gc.ca/jobsearch/";
  const seen = new Map();
  let ok = 0, failed = 0, skipped = 0;
  const started = Date.now();
  const searches = jobbankSearches(cfg);
  for (const { q, where } of searches) {
    if (cfg.budgetMs && Date.now() - started > cfg.budgetMs) { skipped++; continue; }
    const u = `${base}feed/jobSearchRSSfeed?searchstring=${encodeURIComponent(q)}&locationstring=${encodeURIComponent(where)}&fage=${cfg.maxDaysOld}&sort=D&rows=100`;
    try {
      const xml = await fetchText(u, { headers: { Accept: "application/atom+xml,application/xml,*/*" } }); ok++;
      let n = 0, fresh = 0;
      for (const e of atomEntries(xml)) { n++; if (e.id && !seen.has(e.id)) { seen.set(e.id, { ...e, q: q || where }); fresh++; } }
      if (cfg.verbose !== false) log(`Job Bank "${q}" in "${where}": ${n} listed, ${fresh} new`);
    }
    catch (e) { failed++; log(`Job Bank "${q}" in ${where}: ${e.message}`); }
    await pause(cfg.delayMs);
  }
  if (skipped) log(`Job Bank: ${skipped} searches skipped (time budget of ${Math.round(cfg.budgetMs / 60000)} minutes used)`);
  const all = [...seen.values()].filter((e) => inCanada(e.loc)).sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated));
  /* one lane per search word, newest first, taken in turn: the postings that are opened (5 seconds each) then come from every kind of work, not only from the word that found the most */
  const lanes = new Map();
  for (const e of all) { if (!lanes.has(e.q)) lanes.set(e.q, []); lanes.get(e.q).push(e); }
  const queue = [], L = [...lanes.values()];
  for (let i = 0; L.some((l) => i < l.length); i++) for (const l of L) if (i < l.length) queue.push(l[i]);
  const cand = queue.slice(0, cfg.maxDetails);
  const jobs = [];
  for (const e of cand) {
    const url = `https://www.jobbank.gc.ca/jobsearch/jobposting/${e.id}`;
    let d = null;
    try { d = jobbankDetail(await fetchText(url, { headers: { Accept: "text/html" } })); } catch (err) { failed++; log(`Job Bank ${e.id}: ${err.message}`); }
    await pause(cfg.delayMs);
    if (d && !d.description && !d.req) {      // partner postings show their text only on the French page
      try { const fr = jobbankDetail(await fetchText(`https://www.guichetemplois.gc.ca/jobsearch/jobposting/${e.id}`, { headers: { Accept: "text/html" } })); d.description = fr.description; d.req = fr.req; } catch { /* keep what we have */ }
      await pause(cfg.delayMs);
    }
    const body = d ? breakHeadings([d.summary && "Job summary:\n" + d.summary, d.description, d.req].filter(Boolean).join("\n")) : "";
    const full = d && (d.description || d.req);
    jobs.push({
      company: (d && d.employer) || e.employer || "Unknown", title: (d && d.title) || e.title, loc: e.loc.replace(/\s*\((\w\w)\)\s*$/, ", $1"),
      date: e.updated.slice(0, 10), ageH: hoursSince(e.updated, nowMs),
      type: jbType(((d && d.title) || e.title) + " " + e.title, (d && d.summary) || ""),
      sources: [{ src: "Job Bank", url }, ...(d && d.partner ? [{ src: d.partner.name, url: d.partner.url }] : [])], desc: cut(body), ...(full ? {} : { partial: true }),
    });
  }
  /* the rest of the list is not opened one by one (5 seconds each): it is kept with its title, employer, place and date only */
  for (const e of queue.slice(cfg.maxDetails, cfg.maxDetails + (cfg.maxListed ?? 1e6))) {
    jobs.push({
      company: e.employer || "Unknown", title: e.title, loc: e.loc.replace(/\s*\((\w\w)\)\s*$/, ", $1"),
      date: e.updated.slice(0, 10), ageH: hoursSince(e.updated, nowMs), type: typeFrom(e.title),
      sources: [{ src: "Job Bank", url: `https://www.jobbank.gc.ca/jobsearch/jobposting/${e.id}` }], desc: "", partial: true,
    });
  }
  return { jobs: jobs.filter((j) => j.title), ok, failed, listed: seen.size, inArea: all.length, ...(skipped ? { skipped } : {}) };
}

/* ---------- The Muse (free public API, no key needed for testing: 500 requests an hour) ---------- */
export async function muse(cfg, nowMs, log) {
  const out = [];
  let ok = 0, failed = 0;
  const key = process.env.MUSE_API_KEY ? `&api_key=${encodeURIComponent(process.env.MUSE_API_KEY)}` : "";
  const places = cfg.locations && cfg.locations.length ? cfg.locations : [cfg.location];
  for (const place of places) {
    for (const level of cfg.levels) {
      for (let page = 0; page < cfg.pages; page++) {
        try {
          const d = await fetchJson(`https://www.themuse.com/api/public/jobs?page=${page}&location=${encodeURIComponent(place)}&level=${encodeURIComponent(level)}${key}`);
          ok++;
          for (const x of d.results || []) out.push({
            company: (x.company && x.company.name) || "Unknown", title: x.name, loc: (x.locations || []).map((l) => l.name).join(" / "),
            date: String(x.publication_date || "").slice(0, 10), ageH: hoursSince(x.publication_date, nowMs),
            type: (x.levels || []).some((l) => /intern/i.test(l.name)) ? "Internship" : typeFrom(x.name),
            sources: [{ src: "The Muse", url: (x.refs && x.refs.landing_page) || "" }], desc: cut(stripHtml(x.contents)),
          });
          if (page + 1 >= (d.page_count || 0)) break;
        } catch (e) { failed++; log(`The Muse ${place} ${level} page ${page}: ${e.message}`); break; }
        await sleep(250);
      }
    }
  }
  return { jobs: out.filter(keep), ok, failed };
}

/* ---------- Workable's own job search (jobs.workable.com): the open postings of every company that hires through Workable ---------- */
/* One public JSON list, 20 postings a page with a page token, each with its full text. Read politely: about one request a second. */
export async function workableSearch(cfg, nowMs, log, pause = sleep) {
  const out = [], seen = new Set();
  let ok = 0, failed = 0, listed = 0, stop = "";
  const t0 = Date.now();
  const limit = cfg.limit || 20;
  for (const place of cfg.locations && cfg.locations.length ? cfg.locations : ["Canada"]) {
    let token = "";
    for (let page = 0; page < (cfg.maxPages ?? 500); page++) {
      if (cfg.budgetMs && Date.now() - t0 > cfg.budgetMs) { stop = `time budget used after ${page} pages of ${place}`; break; }
      const url = `https://jobs.workable.com/api/v1/jobs?location=${encodeURIComponent(place)}&limit=${limit}` + (token ? `&pageToken=${encodeURIComponent(token)}` : "");
      let d = null;
      for (let attempt = 0; attempt < 2 && !d; attempt++) {
        try { d = await fetchJson(url); ok++; }
        catch (e) { failed++; if (attempt) { stop = `${place} page ${page}: ${e.message}`; log("Workable jobs " + stop); } else await pause(3000); }
      }
      if (!d) break;
      for (const x of d.jobs || []) {
        if (!x || !x.id || seen.has(x.id)) continue;
        seen.add(x.id); listed++;
        const l = x.location || {};
        const where = (x.locations && x.locations.length ? x.locations : [[l.city, l.subregion, l.countryName].filter(Boolean).join(", ")]).filter(Boolean).join(" / ");
        out.push({
          company: (x.company && x.company.title) || "Unknown", title: x.title,
          loc: where + (x.workplace === "remote" ? " / Remote" : ""),
          date: String(x.created || "").slice(0, 10), ageH: hoursSince(x.created, nowMs),
          type: typeFrom((x.employmentType || "") + " " + x.title), sources: [{ src: "Workable", url: x.url }],
          desc: cut(stripHtml([x.description, x.requirementsSection, x.benefitsSection].filter(Boolean).join("\n"))),
        });
      }
      token = d.nextPageToken || "";
      if (!token || !(d.jobs || []).length) break;
      await pause(cfg.delayMs ?? 700);
    }
  }
  const jobs = out.filter(keep);
  return { jobs, ok, failed, listed, inArea: jobs.length, ...(stop ? { stop } : {}) };
}

/* ---------- Workday career sites (the JSON behind every myworkdayjobs.com page, no login) ---------- */
/* a Workday career page address (https://cae.wd3.myworkdayjobs.com/en-US/career) is enough: the tenant is the first part of the host */
export function workdayFromUrl(url, name) {
  const u = new URL(url);
  const parts = u.pathname.split("/").filter(Boolean).filter((x) => !/^[a-z]{2}-[A-Z]{2}$/.test(x));
  const tenant = u.hostname.split(".")[0];
  if (!/\.myworkdayjobs\.com$/.test(u.hostname) || !parts[0]) throw new Error("not a Workday career page address: " + url);
  return { name: name || pretty(tenant), host: u.hostname, tenant, site: parts[0] };
}
const WD_AGE = (t) => { const s = norm(t); if (/today|aujourd/.test(s)) return 8; if (/yesterday|hier/.test(s)) return 32; const m = /(\d+)\+?\s*(?:days?|jours?)/.exec(s); return m ? (+m[1]) * 24 + (/\+/.test(s) ? 24 : 12) : null; };
/* Workday lists the places of a career site in the `facets` of its answer. Some sites have a country facet with "Canada" in it; others list provinces,
   cities or offices ("Canada - Mississauga"). Either way the values that are in Canada can be selected together to get every Canadian posting. */
export function canadaFacet(facets) {
  const groups = [];
  const walk = (list, parent) => {
    for (const f of list || []) {
      const kids = f.values || [];
      if (kids.some((x) => x.values)) walk(kids, f);                       // locationMainGroup -> locationCountry / locations
      else if (f.facetParameter && kids.length) groups.push(f);
    }
  };
  walk(facets);
  let best = null;
  for (const f of groups) {
    if (!/country|location|province|region|city/i.test(f.facetParameter)) continue;
    const country = /country/i.test(f.facetParameter) ? f.values.filter((x) => /^canada$/i.test(String(x.descriptor || "").trim())) : [];
    const ins = country.length ? country : f.values.filter((x) => x.id && inCanada(String(x.descriptor || "")));
    if (!ins.length) continue;
    const count = ins.reduce((n, x) => n + (x.count || 0), 0);
    if (!best || country.length || (!best.country && count > best.count)) best = { param: f.facetParameter, ids: ins.map((x) => x.id).slice(0, 300), count, country: country.length > 0 };
    if (country.length) break;
  }
  return best && { param: best.param, ids: best.ids, count: best.count };
}
const WD_CITIES = ["Canada", "Montreal", "Toronto", "Vancouver", "Calgary", "Ottawa", "Edmonton", "Winnipeg", "Halifax", "Quebec", "Mississauga", "stage", "intern"];
/* Every Canadian posting of a career site: the title, place and age of all of them (20 per request), and the full text of the newest `maxDetails`. */
/* Workday is one service for all its employers, and it limits how fast one visitor may ask: two employers at a time, 0.25 s
   between requests and 1 s between employers. The full text is read for the 60 newest postings of each employer (100 before
   Dec 20, 2026); the others keep their title, place and age. */
export const WD_GAP = 250, WD_DETAILS = 60, WD_POOL = 2, WD_PAUSE = 1000;
export async function workday(b, nowMs, log) {
  const base = `https://${b.host}/wday/cxs/${b.tenant}/${b.site}`;
  const maxList = b.maxList || 3000, maxDetails = b.maxDetails ?? WD_DETAILS;
  const page = (applied, off, q) => politely(() => postJson(`${base}/jobs`, { appliedFacets: applied, limit: 20, offset: off, searchText: q || "" }));
  const first = await page({}, 0, "");
  const fac = canadaFacet(first.facets);
  const inCa = !!fac || !!b.allCanada;                                                          // allCanada: every posting of this site is in Canada (the config says so)
  const found = new Map();
  const read = async (applied, q, limit, head) => {
    let total = null;                                                   // Workday gives the total on the first page only; later pages say 0
    for (let off = 0; off < limit; off += 20) {
      const d = off === 0 && head ? head : await page(applied, off, q);
      const rows = d.jobPostings || [];
      if (off === 0) total = d.total;
      for (const p of rows) found.set(p.externalPath, p);
      if (rows.length < 20 || (total && off + 20 >= total)) break;
      await sleep(WD_GAP);
    }
  };
  if (fac) await read({ [fac.param]: fac.ids }, "", maxList);                                  // the site says which postings are in Canada
  else if ((first.total || 0) <= maxList) await read({}, "", maxList, first);                   // a site without that facet: read it all
  else for (const q of b.queries || WD_CITIES) await read({}, q, 400);                          // a very big site without it: search the Canadian cities
  const known = (p) => inCa || inCanada(p.locationsText || "");
  const rows = [...found.values()].filter((p) => known(p) || /\d+\s+locations?/i.test(p.locationsText || "") || !p.locationsText)
    .sort((x, y) => (WD_AGE(x.postedOn) ?? 1e9) - (WD_AGE(y.postedOn) ?? 1e9));
  const out = [];
  for (const p of rows.slice(0, maxDetails)) {
    try {
      const det = await politely(() => fetchJson(`${base}${p.externalPath}`, { headers: { Accept: "application/json", "Accept-Language": "en-US" } }));
      const i = det.jobPostingInfo || {};
      const loc = [i.location, ...(i.additionalLocations || [])].filter(Boolean).join(" / ") || p.locationsText || "";
      const posted = i.startDate ? Date.parse(i.startDate + "T00:00:00Z") : null;
      out.push({
        company: b.name, title: i.title || p.title, loc: inCa && !inCanada(loc) ? (loc ? loc + ", Canada" : "Canada") : loc, date: i.startDate || "",
        ageH: posted ? Math.max(0, (nowMs - posted) / 36e5) : WD_AGE(i.postedOn || p.postedOn),
        type: typeFrom(`${i.timeType || ""} ${i.title || p.title}`),
        sources: [{ src: "Workday", url: i.externalUrl || `https://${b.host}/${b.site}${p.externalPath}` }], desc: cut(stripHtml(i.jobDescription)),
      });
    } catch (e) { if (e.status !== 404) log(`Workday ${b.tenant} ${p.externalPath}: ${e.message}`); }
    await sleep(WD_GAP);
  }
  /* the rest of the list is kept with its title, place and age only; the age is turned into a date so the record does not change from one day to the next */
  for (const p of rows.slice(maxDetails)) {
    if (!known(p)) continue;
    const age = WD_AGE(p.postedOn);
    const date = age == null ? "" : new Date(nowMs - age * 36e5).toISOString().slice(0, 10);
    const loc = p.locationsText || "";
    out.push({
      company: b.name, title: p.title, loc: inCanada(loc) ? loc : (loc ? loc + ", Canada" : "Canada"), date,
      ageH: date ? hoursSince(date + "T12:00:00Z", nowMs) : null, type: typeFrom(p.title),
      sources: [{ src: "Workday", url: `https://${b.host}/${b.site}${p.externalPath}` }], desc: "", partial: true,
    });
  }
  return out.filter(keep);
}

/* ---------- more public job boards ---------- */
export async function workable(slug, nowMs) {
  const d = await fetchJson(`https://apply.workable.com/api/v1/widget/accounts/${slug}?details=true`);
  return (d.jobs || []).map((x) => ({
    company: d.name || pretty(slug), title: x.title,
    loc: [...new Set([[x.city, x.state, x.country].filter(Boolean).join(", "), ...(x.locations || []).map((l) => [l.city, l.region, l.country].filter(Boolean).join(", "))].filter(Boolean))].join(" / ") + (x.telecommuting ? " / Remote" : ""),
    date: String(x.published_on || x.created_at || "").slice(0, 10), ageH: hoursSince(x.published_on || x.created_at, nowMs),
    type: typeFrom((x.employment_type || "") + " " + x.title), sources: [{ src: "Workable", url: x.url || x.shortlink }], desc: cut(stripHtml(x.description)),
  })).filter((j) => j.title && keep(j));
}
export async function recruitee(slug, nowMs) {
  const d = await fetchJson(`https://${slug}.recruitee.com/api/offers/`);
  return (d.offers || []).map((x) => ({
    company: x.company_name || pretty(slug), title: x.title,
    loc: (x.location || [x.city, x.country].filter(Boolean).join(", ")) + (x.country_code === "CA" && !/canada/i.test(x.location || x.country || "") ? ", Canada" : "") + (x.remote ? " / Remote" : ""),
    date: String(x.published_at || x.created_at || "").slice(0, 10), ageH: hoursSince(x.published_at || x.created_at, nowMs),
    type: typeFrom((x.employment_type_code || "") + " " + x.title), sources: [{ src: "Recruitee", url: x.careers_url }],
    desc: cut(stripHtml((x.description || "") + "\n" + (x.requirements || ""))),
  })).filter((j) => j.title && keep(j));
}
export async function breezy(slug, nowMs) {
  const d = await fetchJson(`https://${slug}.breezy.hr/json`);
  if (!Array.isArray(d)) throw Object.assign(new Error("not a Breezy board"), { status: 404 });
  const jobs = d.map((x) => ({
    company: (x.company && x.company.name) || pretty(slug), title: x.name, loc: (x.location && x.location.name) || "",
    date: String(x.published_date || "").slice(0, 10), ageH: hoursSince(x.published_date, nowMs),
    type: typeFrom(((x.type && x.type.name) || "") + " " + x.name), sources: [{ src: "Breezy", url: x.url }], desc: cut(stripHtml(x.description || "")),
  }));
  for (const j of jobs.filter((j) => !j.desc && inCanada(j.loc)).slice(0, 40)) {   // the list has no text: read the posting's own page
    try { const ld = jsonLdJobs(await fetchText(j.sources[0].url, { headers: { Accept: "text/html" } }))[0]; if (ld) j.desc = cut(stripHtml(ld.description)); } catch { /* keep the title only */ }
  }
  return jobs.filter((j) => j.title && keep(j));
}
export async function bamboohr(slug, nowMs) {
  const d = await fetchJson(`https://${slug}.bamboohr.com/careers/list`);
  if (!d || !Array.isArray(d.result)) throw Object.assign(new Error("not a BambooHR board"), { status: 404 });
  const out = [];
  for (const x of d.result) {
    const loc = [x.location && x.location.city, x.location && x.location.state].filter(Boolean).join(", ");
    if (!inCanada(loc)) continue;
    let desc = "", date = "";
    try { const det = await fetchJson(`https://${slug}.bamboohr.com/careers/${x.id}/detail`); const o = (det.result && det.result.jobOpening) || {}; desc = cut(stripHtml(o.description)); date = String(o.datePosted || "").slice(0, 10); } catch { /* title only */ }
    out.push({ company: pretty(slug), title: x.jobOpeningName, loc, date, ageH: hoursSince(date, nowMs), type: typeFrom((x.employmentStatusLabel || "") + " " + x.jobOpeningName),
      sources: [{ src: "BambooHR", url: `https://${slug}.bamboohr.com/careers/${x.id}` }], desc });
  }
  return out.filter(keep);
}
export async function personio(slug, nowMs) {
  let xml = "", base = "";
  for (const host of [`${slug}.jobs.personio.de`, `${slug}.jobs.personio.com`]) {
    try { xml = await fetchText(`https://${host}/xml?language=en`, { headers: { Accept: "application/xml,text/xml,*/*" } }); } catch (e) { if (e.status === 404) continue; throw e; }
    if (xml.includes("<workzag-jobs")) { base = host; break; }
    xml = "";
  }
  if (!xml) throw Object.assign(new Error("not a Personio board"), { status: 404 });
  return xmlAll(xml, "position").map((p) => {
    const parts = xmlAll(p, "jobDescription").map((d) => `${xmlGet(d, "name")}\n${stripHtml(xmlGet(d, "value"))}`);
    const created = xmlGet(p, "createdAt");
    return { company: xmlGet(p, "subcompany") || pretty(slug), title: xmlGet(p, "name"), loc: [xmlGet(p, "office"), ...xmlAll(p, "additionalOffices").flatMap((a) => xmlAll(a, "office"))].filter(Boolean).join(" / "),
      date: created.slice(0, 10), ageH: hoursSince(created, nowMs), type: typeFrom(`${xmlGet(p, "employmentType")} ${xmlGet(p, "schedule")} ${xmlGet(p, "name")}`),
      sources: [{ src: "Personio", url: `https://${base}/job/${xmlGet(p, "id")}` }], desc: cut(parts.join("\n")) };
  }).filter((j) => j.title && keep(j));
}
export async function teamtailor(slug, nowMs) {
  const xml = await fetchText(`https://${slug}.teamtailor.com/jobs.rss`, { headers: { Accept: "application/rss+xml,application/xml,*/*" } });
  if (!/<rss|<channel/.test(xml)) throw Object.assign(new Error("not a Teamtailor board"), { status: 404 });
  return xmlAll(xml, "item").map((it) => {
    const pub = xmlGet(it, "pubDate");
    const cities = xmlAll(it, "tt:city").map(cdata).filter(Boolean);
    return { company: pretty(slug), title: decode(xmlGet(it, "title")), loc: cities.length ? cities.join(" / ") : xmlGet(it, "tt:location") || "", date: pub ? new Date(pub).toISOString().slice(0, 10) : "",
      ageH: hoursSince(pub, nowMs), type: typeFrom(decode(xmlGet(it, "title"))), sources: [{ src: "Teamtailor", url: xmlGet(it, "link") }], desc: cut(stripHtml(xmlGet(it, "description"))) };
  }).filter((j) => j.title && keep(j));
}
/* any career page or posting page that publishes schema.org JobPosting data */
export async function pages(urls, nowMs, log) {
  const out = [];
  let ok = 0, failed = 0;
  for (const u of urls) {
    try { const html = await fetchText(u, { headers: { Accept: "text/html" } }); ok++; for (const x of jsonLdJobs(html)) out.push(jobFromJsonLd(x, nowMs, "Career page", u)); }
    catch (e) { failed++; log(`Career page ${u}: ${e.message}`); }
    await sleep(500);
  }
  return { jobs: out.filter((j) => j.title && j.company && keep(j)), ok, failed };
}

/* ---------- career sites that list their postings in a sitemap and publish schema.org JobPosting data on each posting page ---------- */
/* { name, sitemap, include?, max? }: `include` is a regular expression on the posting address (to leave out news and product pages), `max` the number of postings read
   (default 150, newest first when the sitemap gives dates). robots.txt is read first, and a path it disallows for everyone is never fetched. */
export function robotsAllows(robotsTxt, pathname) {
  const groups = [];
  let cur = null, lastWasAgent = false;
  for (const raw of String(robotsTxt || "").split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) { if (!line) lastWasAgent = false; continue; }
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") { if (!lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); lastWasAgent = true; continue; }
    lastWasAgent = false;
    if (cur && (k === "disallow" || k === "allow")) cur.rules.push([k, v]);
  }
  const mine = groups.filter((g) => g.agents.includes("path-match")), star = groups.filter((g) => g.agents.includes("*"));
  const rules = (mine.length ? mine : star).flatMap((g) => g.rules);
  let best = null;   /* the longest matching rule wins; Allow wins a tie */
  for (const [k, v] of rules) {
    if (!v) continue;
    const re = new RegExp("^" + v.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
    if (re.test(pathname) && (!best || v.length > best[1].length || (v.length === best[1].length && k === "allow"))) best = [k, v];
  }
  return !best || best[0] === "allow";
}
export function sitemapEntries(xml) {
  const children = [], urls = [];
  for (const m of String(xml).matchAll(/<(sitemap|url)>([\s\S]*?)<\/\1>/gi)) {
    const loc = xmlGet(m[2], "loc"), last = xmlGet(m[2], "lastmod");
    if (loc) (m[1].toLowerCase() === "sitemap" ? children : urls).push({ loc, last });
  }
  return { children, urls };
}
export async function sitemapSource(cfg, nowMs, log, pause = sleep) {
  const out = [];
  let ok = 0, failed = 0, listed = 0, blocked = 0;
  const host = new URL(cfg.sitemap).origin;
  let robots = "";
  try { robots = await fetchText(host + "/robots.txt"); } catch { /* no robots.txt: nothing is disallowed */ }
  if (!robotsAllows(robots, new URL(cfg.sitemap).pathname)) return { jobs: [], ok, failed, listed, blocked: 1, stop: "robots.txt disallows the sitemap" };
  const include = cfg.include ? new RegExp(cfg.include, "i") : null;
  let urls = [];
  try {
    const top = sitemapEntries(await fetchText(cfg.sitemap)); ok++;
    urls = top.urls;
    for (const c of top.children.slice(0, cfg.maxSitemaps || 6)) {
      if (cfg.childInclude && !new RegExp(cfg.childInclude, "i").test(c.loc)) continue;
      try { urls.push(...sitemapEntries(await fetchText(c.loc)).urls); ok++; } catch (e) { failed++; log(`Sitemap ${c.loc}: ${e.message}`); }
      await pause(500);
    }
  } catch (e) { return { jobs: [], ok, failed: failed + 1, listed, blocked, stop: e.message }; }
  urls = urls.filter((u) => !include || include.test(u.loc)).sort((a, b) => String(b.last).localeCompare(String(a.last)));
  listed = urls.length;
  for (const u of urls.slice(0, cfg.max || 150)) {
    if (!robotsAllows(robots, new URL(u.loc).pathname)) { blocked++; continue; }
    try { const html = await fetchText(u.loc, { headers: { Accept: "text/html" } }); ok++; for (const x of jsonLdJobs(html)) out.push(jobFromJsonLd(x, nowMs, cfg.name || "Career site", u.loc)); }
    catch (e) { failed++; if (failed <= 3) log(`${cfg.name} ${u.loc}: ${e.message}`); }
    await pause(cfg.delayMs ?? 700);
  }
  const jobs = out.filter((j) => j.title && (j.company || cfg.company) && keep(j)).map((j) => ({ ...j, company: j.company || cfg.company }));
  return { jobs, ok, failed, listed, blocked };
}

/* ---------- search services that give a free key (set the key as a repository secret to switch them on) ---------- */
export async function jooble(cfg, key, nowMs, log) {
  const out = [];
  let ok = 0, failed = 0;
  for (const place of placesOf(cfg)) for (const qi of place.queries) {
    const { q, pages } = queryOf(qi, 1);
    for (let page = 1; page <= pages; page++) {
    try {
      const d = await postJson(`https://jooble.org/api/${key}`, { keywords: q, location: place.where, page });
      ok++;
      for (const x of d.jobs || []) out.push({ company: x.company || "Unknown", title: stripHtml(x.title), loc: x.location || "", date: String(x.updated || "").slice(0, 10), ageH: hoursSince(x.updated, nowMs),
        type: typeFrom((x.type || "") + " " + x.title), sources: [{ src: "Jooble", url: x.link }], desc: cut(stripHtml(x.snippet)), partial: true });
      if (!(d.jobs || []).length) break;
    } catch (e) { failed++; log(`Jooble "${q}" in ${place.where} page ${page}: ${e.message}`); if (e.status === 401 || e.status === 403) return { jobs: out.filter((j) => j.title && keep(j)), ok, failed, stop: e.message }; break; }
    await sleep(cfg.delayMs || 1000);
    }
  }
  return { jobs: out.filter((j) => j.title && keep(j)), ok, failed };
}
export async function careerjet(cfg, key, nowMs, log) {
  const out = [];
  let ok = 0, failed = 0;
  for (const q of cfg.queries) {
    try {
      const u = new URL("https://search.api.careerjet.net/v4/query");
      u.search = new URLSearchParams({ locale_code: cfg.locale || "en_CA", keywords: q, location: cfg.where, sort: "date", page: "1", page_size: "50", user_ip: "127.0.0.1", user_agent: UA }).toString();
      const d = await fetchJson(u.toString(), { headers: { Authorization: "Basic " + Buffer.from(key + ":").toString("base64"), Accept: "application/json" } });
      ok++;
      for (const x of d.jobs || []) out.push({ company: x.company || "Unknown", title: stripHtml(x.title), loc: x.locations || "", date: String(x.date || "").slice(0, 10), ageH: hoursSince(x.date, nowMs),
        type: typeFrom(x.title + " " + (x.description || "")), sources: [{ src: "Careerjet", url: x.url }], desc: cut(stripHtml(x.description)), partial: true });
    } catch (e) { failed++; log(`Careerjet "${q}": ${e.message}`); if (e.status === 401 || e.status === 403) break; }
    await sleep(cfg.delayMs || 1000);
  }
  return { jobs: out.filter((j) => j.title && keep(j)), ok, failed };
}

/* Which postings go into jobs.json. All of them, unless there are more than `maxJobs` (the page keeps every record in memory):
   then the internships, co-ops and part-time jobs go in first (they are the rarest) and the rest are shared out one by one across the
   fields (software, health, trades, finance...), newest first, with at most `perCompany` from one employer, so no field or employer fills the list.
   The posting texts are not in jobs.json (they are in docs/d), so the size of the texts no longer limits how many postings are kept. */
export function selectJobs(jobs, { maxJobs = 60000, perCompany = 1500, rareShare = 0.3 } = {}) {
  const fresh = (a, b) => (a.ageH ?? 1e9) - (b.ageH ?? 1e9);
  if (jobs.length <= maxJobs) return jobs.slice().sort(fresh);
  const meta = loadJobMeta();
  const per = new Map(), taken = new Set(), out = [];
  const take = (j, cap) => {
    const c = norm(j.company);
    if ((per.get(c) || 0) >= cap || out.length >= maxJobs) return false;
    per.set(c, (per.get(c) || 0) + 1); out.push(j); taken.add(j); return true;
  };
  const sorted = jobs.slice().sort(fresh);
  let rare = 0;
  for (const j of sorted) {
    if (!(j.type === "Internship" || j.type === "Part-time" || meta.jobLevel(j.title, "", "").lvl === 0)) continue;
    if (rare >= maxJobs * rareShare) break;
    if (take(j, perCompany * 2)) rare++;
  }
  const queues = new Map();
  for (const j of sorted) {
    if (taken.has(j)) continue;
    const f = meta.fieldOf(j.title).id;
    if (!queues.has(f)) queues.set(f, []);
    queues.get(f).push(j);
  }
  const lists = [...queues.values()], at = lists.map(() => 0);
  let progress = true;
  while (progress && out.length < maxJobs) {
    progress = false;
    for (let k = 0; k < lists.length; k++) {
      while (at[k] < lists[k].length) { if (take(lists[k][at[k]++], perCompany)) { progress = true; break; } }
    }
  }
  return out.sort(fresh);
}

/* ---------- the two kinds of file ---------- */
/* A posting has a short id (from its company and title, the same key that merges duplicates). Its text is saved in one of 64 files by id,
   so the page loads a file only when a card is opened, and the same posting is in the same place and the same order every day (the daily
   change in the repository is then only the postings that came and went). */
export const SHARDS = 64;
/* One posting = one employer + one title + one province: "Cashier" at the same chain in Ontario and in Alberta are two postings (so the province filter finds both),
   while the same posting seen on two job boards is one. */
export const dedupKey = (j) => norm(j.company) + "|" + norm(j.title) + "|" + (j.province ?? provinceOf(j.loc));
export const jobId = (j) => crypto.createHash("sha1").update(dedupKey(j)).digest("hex").slice(0, 10);
export const shardOf = (id) => String(parseInt(String(id).slice(0, 2), 16) >> 2).padStart(2, "0");
export function splitJobs(out) {
  const at = Date.parse(out.updatedAt);
  const texts = Array.from({ length: SHARDS }, () => ({}));
  const jobs = out.jobs.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map((j) => {
    const { desc, ageH, ...rest } = j;
    if (desc) texts[+shardOf(j.id)][j.id] = desc;
    /* the moment of posting (not "hours ago"), rounded to the second: it does not change from one day to the next */
    return ageH == null ? rest : { ...rest, postedAt: new Date(Math.round((at - ageH * 36e5) / 1000) * 1000).toISOString() };
  });
  return { index: { ...out, jobs }, texts };
}
export function writeOutput(out, { indexFile = OUT, textDir = OUT_TEXT } = {}) {
  const { index, texts } = splitJobs(out);
  fs.mkdirSync(textDir, { recursive: true });
  texts.forEach((t, i) => fs.writeFileSync(path.join(textDir, String(i).padStart(2, "0") + ".json"), JSON.stringify(t)));
  fs.writeFileSync(indexFile, JSON.stringify(index));
  return { jobs: index.jobs.length, indexBytes: fs.statSync(indexFile).size, textBytes: texts.reduce((n, t) => n + JSON.stringify(t).length, 0) };
}

/* The records need the dictionary, the keyword engine, the level rules and the text that stands in for an occupation; when none of these
   changed, a posting whose text has the same length as yesterday keeps yesterday's record (reading a text takes about 40 ms, so 10,000
   postings would take minutes). */
export function profileVersion(dir = path.join(ROOT, "docs")) {
  const h = crypto.createHash("sha1");
  for (const f of ["skills.json", "matcher.js", "jobmeta.js", "noc/noc_library.lite.json", "noc/noc_library.js"]) { try { h.update(fs.readFileSync(path.join(dir, f))); } catch { h.update(f); } }
  h.update(occupationText.toString());
  return h.digest("hex").slice(0, 10);
}
export function readPrevious(file = OUT, version = profileVersion()) {
  try {
    const d = JSON.parse(fs.readFileSync(file, "utf8"));
    if (d.profileV !== version) return new Map();
    return new Map((d.jobs || []).filter((j) => j.id && j.kw).map((j) => [j.id, j]));
  } catch { return new Map(); }
}

/* What the page needs to rank a posting without its text, worked out here once: its id, its main keywords (kw, kt), its level (lv), its language (lg),
   things to check in the wording (df) and the length of the text (dl). */
export function addProfiles(jobs, log = console.log, prev = new Map(), lib = null) {
  let E;
  try { E = loadMatcher().engine(loadSkills()); } catch (e) { log("Keyword profiles skipped: " + e.message); E = null; }
  const meta = loadJobMeta();
  const occ = new Map();   // the keywords of one occupation, once per occupation and language
  let reused = 0;
  for (const j of jobs) {
    const text = j.desc || "";
    j.id = jobId(j);
    j.dl = text.length;
    const old = prev.get(j.id);
    if (old && old.dl === j.dl && (old.op ? old.noc && old.noc.c : null) === (j.op ? j.noc.c : null)) {
      j.lv = old.lv; j.lg = old.lg; j.kw = old.kw; j.kt = old.kt;
      if (old.df) j.df = old.df;
      reused++;
      continue;
    }
    const lv = meta.jobLevel(j.title, text, j.type || "");
    j.lv = [lv.lvl, lv.why];
    j.lg = meta.langOf(j.title, text);
    const df = meta.descFlags(text);
    if (df.length) j.df = df;
    if (E && j.op && lib) {
      /* no text of its own: the keywords of the title, then those of its occupation's official description */
      const k = j.noc.c + "|" + j.lg;
      if (!occ.has(k)) occ.set(k, occupationText(lib, j.noc.c, j.lg));
      const p = E.profile(j.title, occ.get(k)); j.kw = p.kw; j.kt = p.kt;
    } else if (E) { const p = E.profile(j.title, text); j.kw = p.kw; j.kt = p.kt; }
  }
  if (prev.size) log(`Records: ${reused} reused from the previous collection, ${jobs.length - reused} read.`);
  return jobs;
}

/* ---------- Job Bank jobs: their occupation (NOC) ----------
   Job Bank shows the full text of only a few postings to a script (its terms forbid reading the rest), so most Job Bank jobs have
   only a title. Their title is a standard occupation title, so it gives the occupation (NOC code) from docs/noc, and the official
   description of that occupation (duties, skills, education, certifications) stands in for the employer's text. */
export function loadNocLibrary(file = path.join(ROOT, "docs", "noc", "noc_library.lite.json")) {
  return nocLib.prepare(JSON.parse(fs.readFileSync(file, "utf8")));
}
const isJobBank = (j) => j.sources.some((s) => s.src === "Job Bank");
/* a posting whose own text was not read: no text, or only a short part of it */
export const unread = (j) => !!j.partial || !j.desc;
/* The occupation written as a posting (French when the posting is French), so the keyword engine reads it like any other posting:
   its core competencies, then the main duties under a "duties" heading.
   Education and certifications are left out: the card checks them against the CV on its own (Matched / Guess / Missing), and as
   keywords a licence such as "Registration with a provincial or territorial regulatory body" became the Required keywords
   "Registration" and "body", which no CV writes, so registered nurses scored lower on nursing jobs than support workers. */
export function occupationText(lib, code, lang = "en") {
  const p = lib.profiles[code], L = lang === "fr" ? "fr" : "en";
  if (!p) return "";
  const skills = [];
  for (const c of p.core_competencies) for (const x of c.parts) if (!skills.includes(x)) skills.push(x);
  for (const x of p.skills) if (x.rating >= 4 && !skills.includes(x.en)) skills.push(x.en);
  const comp = lib.translations.competencies_en_fr;
  const skillNames = skills.slice(0, 12).map((x) => (L === "fr" && comp[x.toLowerCase()]) || x);
  /* the core competencies come before any heading (not tagged "required": OaSIS lists abilities such as stamina there) */
  return [p.lead[L], ...skillNames.map((x) => "- " + x),
    L === "fr" ? "Fonctions principales" : "Main duties", ...p.duties.slice(0, 12).map((d) => "- " + (d[L] || d.en))].join("\n");
}
/* Gives every Job Bank job its occupation: noc = {c: profile code, en, fr: occupation name, how: "exact title" | "closest title"};
   a job whose text was not read is marked op (scored from its occupation profile). Returns the counts for the log. */
export function addOccupations(jobs, lib, log = console.log) {
  const n = { fullText: 0, exact: 0, closest: 0, none: 0 };
  const memo = new Map();
  for (const j of jobs) {
    delete j.noc; delete j.op;
    if (!isJobBank(j)) continue;
    const key = String(j.title || "");
    if (!memo.has(key)) memo.set(key, nocLib.nocForTitle(lib, key));
    const r = memo.get(key);
    if (r.code) j.noc = { c: r.code, en: r.name.en, fr: r.name.fr, how: r.how };
    if (!unread(j)) n.fullText++;
    else if (!r.code) n.none++;
    else { j.op = 1; n[r.how === "exact title" ? "exact" : "closest"]++; }
  }
  log(`Job Bank: ${n.fullText} with their full text, ${n.exact + n.closest} scored from their occupation profile (${n.exact} exact title, ${n.closest} closest title), ${n.none} with no occupation found (title only).`);
  return n;
}

/* ---------- Job Bank open data (the newest month, all of Canada), grouped by occupation in docs/jobs/noc ---------- */
export async function jobBankOpenData(cfg, { lib, found = [], log = console.log, root = ROOT, fetchFn = fetch, force = false } = {}) {
  const E = loadMatcher().engine(loadSkills());
  const memo = new Map();
  /* the occupation of a NOC code: its first OaSIS profile, its names, and the keywords of its official description */
  const occupation = (noc) => {
    if (memo.has(noc)) return memo.get(noc);
    const n = lib && lib.nocs[noc];
    const o = n ? { code: n.profiles[0], en: n.name.en, fr: n.name.fr,
      kw: { en: E.profile("", occupationText(lib, n.profiles[0], "en")).kw, fr: E.profile("", occupationText(lib, n.profiles[0], "fr")).kw } } : null;
    memo.set(noc, o);
    return o;
  };
  const tk = new Map();
  const titleKw = (t) => { if (!tk.has(t)) tk.set(t, E.profile(t, "", 10).kw); return tk.get(t); };
  const version = profileVersion();
  const data = await openData.download(cfg, { root, log, fetchFn, force });
  if (data.skipped) {
    const idx = openData.readIndex(openData.OUT_DIR(root));
    if (idx && idx.profileV !== version) { openData.refreshKeywords(root, occupation, version, titleKw); log("Job Bank open data: occupation keywords refreshed"); }
    log(`Job Bank open data: ${data.skipped}`);
    return { jobs: idx ? idx.total : 0, month: data.label, newMonth: false };
  }
  const seen = new Set(found.map((j) => openData.sameKey(j.title, String(j.loc || "").split(",")[0], j.province, j.date)));
  const r = openData.write(data, { root, occupation, titleKw, seen, log, profileV: version });
  return { jobs: r.kept, newMonth: true, ...r };
}

export function merge(list) {
  const m = new Map();
  for (const j of list) {
    const k = dedupKey(j);
    const e = m.get(k);
    if (!e) { m.set(k, { ...j }); continue; }
    if (!e.sources.some((s) => s.url === j.sources[0].url)) e.sources.push(...j.sources);
    if ((e.partial || !e.desc) && j.desc && !j.partial) { e.desc = j.desc; delete e.partial; }
    if (j.ageH != null && (e.ageH == null || j.ageH < e.ageH)) { e.ageH = j.ageH; e.date = j.date || e.date; }
  }
  return [...m.values()];
}

async function pool(items, n, fn) {
  const results = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; results[k] = await fn(items[k]); }
  }));
  return results;
}

/* the employer boards that publish an open feed: one request (or a few) per employer slug */
export const ATS = { greenhouse, lever, ashby, smartrecruiters, workable, recruitee, breezy, bamboohr, personio, teamtailor };
export const LABEL = { greenhouse: "Greenhouse", lever: "Lever", ashby: "Ashby", smartrecruiters: "SmartRecruiters", workable: "Workable", recruitee: "Recruitee", breezy: "Breezy", bamboohr: "BambooHR", personio: "Personio", teamtailor: "Teamtailor" };

/* Every source reports the same few numbers so the page (and you) can see which ones worked:
   jobs (kept for Montreal and the target roles), ok / failed requests, and the first error seen. */
const note = (s, e) => { s.failed = (s.failed || 0) + 1; if (!s.error) s.error = String(e.message || e).slice(0, 160); };

export async function main({ nowMs = Date.now(), log = console.log, write = true, companies, searches, env = process.env, selection = {} } = {}) {
  companies = companies || JSON.parse(fs.readFileSync(path.join(ROOT, "config", "companies.json"), "utf8"));
  searches = searches || JSON.parse(fs.readFileSync(path.join(ROOT, "config", "searches.json"), "utf8"));
  const sources = {};
  const all = [];
  const notFound = [];
  /* Job Bank asks for 5 seconds between requests, so it runs beside everything else instead of after it */
  const run = async (name, cfg, fn) => {
    if (!cfg) return;
    if (cfg.enabled === false) { sources[name] = { skipped: 'switched off ("enabled": false in config/searches.json)' }; return; }
    try {
      const r = await fn();
      sources[name] = { requestsOk: r.ok, requestsFailed: r.failed, jobs: r.jobs.length, ...(r.listed != null ? { listed: r.listed, inCanada: r.inArea } : {}), ...(r.skipped ? { searchesSkipped: r.skipped } : {}), ...(r.stop ? { stoppedEarly: r.stop } : {}) };
      all.push(...r.jobs);
    } catch (e) { sources[name] = { jobs: 0, error: String(e.message || e).slice(0, 160) }; log(`${name}: ${e.message}`); }
  };
  const jobBankRun = run("Job Bank", searches.jobbank, () => jobbank(searches.jobbank, nowMs, log));
  const workableRun = run("Workable jobs", searches.workable, () => workableSearch(searches.workable, nowMs, log));

  /* 1. employer boards that publish an open feed: one request per employer */
  const ats = ATS, label = LABEL;
  const tasks = [];
  for (const k of Object.keys(ats)) {
    const slugs = [...new Set(companies[k] || [])];
    if (!slugs.length) continue;
    sources[label[k]] = { boards: 0, answered: 0, jobs: 0 };
    for (const slug of slugs) tasks.push({ k, slug });
  }
  await pool(tasks, 8, async ({ k, slug }) => {
    const s = sources[label[k]]; s.boards++;
    try { const jobs = await retryOnce(() => ats[k](slug, nowMs)); s.answered++; s.jobs += jobs.length; all.push(...jobs); }
    catch (e) { if (e.status === 404) notFound.push(`${label[k]}:${slug}`); else { note(s, e); log(`${label[k]} ${slug}: ${e.message}`); } }
  });

  /* 2. Workday career sites: a few requests per employer */
  if ((companies.workday || []).length) {
    const s = sources.Workday = { boards: 0, answered: 0, jobs: 0 };
    await pool(companies.workday.map((b) => (typeof b === "string" ? workdayFromUrl(b) : b)), WD_POOL, async (b) => {
      s.boards++;
      try { const jobs = await retryOnce(() => workday(b, nowMs, log)); s.answered++; s.jobs += jobs.length; all.push(...jobs); }
      catch (e) { if (e.status === 404 || e.status === 422) notFound.push(`Workday:${b.tenant}/${b.site}`); else { note(s, e); log(`Workday ${b.tenant}: ${e.message}`); } }
      await sleep(WD_PAUSE);
    });
  }

  /* 3. career pages that publish schema.org JobPosting data */
  if ((companies.pages || []).length) {
    const r = await pages(companies.pages, nowMs, log);
    sources["Career pages"] = { pages: companies.pages.length, requestsOk: r.ok, requestsFailed: r.failed, jobs: r.jobs.length };
    all.push(...r.jobs);
  }

  /* 3b. career sites that list their postings in a sitemap (robots.txt respected) */
  for (const site of companies.sitemaps || []) {
    const r = await sitemapSource(site, nowMs, log);
    sources["Career site: " + (site.name || site.sitemap)] = { listed: r.listed, requestsOk: r.ok, requestsFailed: r.failed, jobs: r.jobs.length, ...(r.blocked ? { blockedByRobots: r.blocked } : {}), ...(r.stop ? { error: r.stop } : {}) };
    all.push(...r.jobs);
  }

  /* 4. public search boards */
  await run("The Muse", searches.muse, () => muse(searches.muse, nowMs, log));

  /* 5. search services that need a free key: switched on by a repository secret */
  const withKey = async (name, cfg, keys, fn) => {
    if (!cfg) return;
    const missing = keys.filter((k) => !env[k]);
    if (missing.length) { sources[name] = { skipped: `${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} not set` }; log(`${name} skipped: set ${missing.join(" and ")}`); return; }
    await run(name, cfg, fn);
  };
  const id = env.ADZUNA_APP_ID, key = env.ADZUNA_APP_KEY;
  if (id && key) {
    const r = await adzuna(searches.adzuna, id, key, nowMs, log);
    sources.Adzuna = { queries: r.queries, ...(searches.adzuna.canada && searches.adzuna.canada.enabled ? { allCanada: adzunaCanadaRequests(searches.adzuna).length } : {}), requestsOk: r.ok, requestsFailed: r.failed, jobs: r.jobs.length, ...(r.stop ? { error: r.stop } : {}) };
    all.push(...r.jobs);
  } else {
    sources.Adzuna = { skipped: "ADZUNA_APP_ID and ADZUNA_APP_KEY are not set" };
    log("Adzuna skipped: set ADZUNA_APP_ID and ADZUNA_APP_KEY");
  }
  await withKey("Jooble", searches.jooble, ["JOOBLE_API_KEY"], () => jooble(searches.jooble, env.JOOBLE_API_KEY, nowMs, log));
  await withKey("Careerjet", searches.careerjet, ["CAREERJET_API_KEY"], () => careerjet(searches.careerjet, env.CAREERJET_API_KEY, nowMs, log));

  await jobBankRun;
  await workableRun;

  /* every kept job is in Canada: save its province (QC, ON, BC... or "Remote – Canada" / "Canada" when the text names no province) */
  const found = merge(all).map((j) => ({ ...j, province: provinceOf(j.loc) })).filter((j) => j.province);
  const kept = selectJobs(found, selection);
  /* the same company paragraph, benefits list or legal notice repeated across postings is not about the job: take it out before
     the keywords are read. Lines the page reads for a flag (security check, work eligibility, language) or for the pay are kept. */
  let boilerplate = null;
  try {
    const meta0 = loadJobMeta();
    boilerplate = stripBoilerplate(kept, { keep: (line) => meta0.descFlags(line).length > 0 });
    log(`Boilerplate: removed ${boilerplate.lines} repeated lines from ${boilerplate.postings} postings (${boilerplate.wordsShare}% of the words).`);
  } catch (e) { log("Boilerplate not removed: " + e.message); }
  let lib = null;
  try { lib = loadNocLibrary(); addOccupations(kept, lib, log); } catch (e) { log("NOC library not used: " + e.message); }
  const jobs = addProfiles(kept, log, write ? readPrevious() : new Map(), lib);
  const oc = searches.jobbankOpen;
  if (write && oc && oc.enabled !== false && lib) {
    try { sources["Job Bank open data"] = await jobBankOpenData(oc, { lib, found, log }); }
    catch (e) { sources["Job Bank open data"] = { error: String(e.message || e).slice(0, 160) }; log("Job Bank open data: " + e.message); }
  }
  const provinces = {}, fields = {};
  const meta = loadJobMeta();
  for (const j of jobs) { provinces[j.province] = (provinces[j.province] || 0) + 1; const f = meta.fieldOf(j.title).id; fields[f] = (fields[f] || 0) + 1; }
  const out = { updatedAt: new Date(nowMs).toISOString(), mock: false, profileV: profileVersion(), sources, notFoundCount: notFound.length, collected: found.length, boilerplate, provinces, fields, jobs };
  log(`Collected ${found.length} postings in Canada, kept ${jobs.length}. ` + Object.entries(sources).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(" | "));
  if (write) {
    if (jobs.length < 10) { log("Fewer than 10 postings. Keeping the previous jobs.json."); process.exitCode = 1; return out; }
    const w = writeOutput(out);
    log(`Wrote docs/jobs.json (${(w.indexBytes / 1e6).toFixed(1)} MB, ${w.jobs} postings) and the texts in docs/d (${(w.textBytes / 1e6).toFixed(1)} MB).`);
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main();

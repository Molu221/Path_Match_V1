// Checks of the Grow maths (docs/grow.js) on the real NOC library. Run: node test/grow.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import * as nl from "../docs/noc/noc_library.js";
import { loadUmd } from "../scripts/umd.mjs";
const Grow = loadUmd("grow.js", "Grow");

const lib = nl.prepare(JSON.parse(fs.readFileSync(new URL("../docs/noc/noc_library.lite.json", import.meta.url), "utf8")));
const market = JSON.parse(fs.readFileSync(new URL("../docs/noc/market.json", import.meta.url), "utf8"));
const titleToNoc = (t, profile) => { const h = nl.nocForTitle(lib, t); return h.code ? (profile ? h.code : h.noc) : null; };
const G = Grow.build(lib, { titleToNoc });
const T = (t) => nl.nocForTitle(lib, t).code;
const names = (p) => p.codes.map((c) => lib.profiles[c].name.en).join(" > ");

// the map uses the four kinds of link, all from the government's descriptions
for (const k of ["supervises", "experience", "ladder", "similar"]) assert.ok(G.counts[k] > 0, "the map has " + k + " links");
assert.equal(G.edges.get(T("cashier")).get("62010.00"), "supervises", "Retail sales supervisors name Cashiers (65.100) among the workers they supervise");
assert.equal(G.edges.get("14402.00").get("13201.01"), "experience", "production logistics coordinators ask for experience as a production clerk");
assert.equal(G.edges.get("32101.01").get("31301.01"), "ladder", "licensed practical nurses -> registered nurses: same field, next level, 'nurse' in both names");
assert.ok(!G.edges.get("31301.01").has("32101.01") || G.edges.get("31301.01").get("32101.01") === "similar", "the ladder only goes up");

// cheapest paths that a career adviser would recognise
const p1 = Grow.cheapestPath(G, T("cashier"), T("retail store manager"));
assert.equal(names(p1), "Cashiers > Retail sales supervisors > Retail and wholesale trade managers");
assert.equal(p1.steps.map((s) => s.kind).join(), "supervises,ladder");
const p2 = Grow.cheapestPath(G, T("barista"), T("restaurant manager"));
assert.ok(names(p2).endsWith("> Food service supervisors > Restaurant and food service managers"), names(p2));
const p3 = Grow.cheapestPath(G, T("production clerk"), T("production logistics coordinator"));
assert.equal(p3.steps.length, 1, "a direct move when the requirements name the job");

// the path is the cheapest one: no single link from the start is cheaper than going through the path's first step
const total = (p) => p.steps.reduce((s, x) => s + x.cost, 0);
for (const p of [p1, p2, p3]) assert.ok(Math.abs(total(p) - p.total) < 1e-9, "the total is the sum of the step costs");
for (const [b] of G.edges.get(T("cashier"))) {
  const q = Grow.cheapestPath(G, b, p1.codes[p1.codes.length - 1]);
  if (q) assert.ok(Grow.stepCost(G, T("cashier"), b).cost + q.total >= p1.total - 1e-9, "no path through " + b + " is cheaper");
}

// the cost of a step: a move, the kind of link, the skill points to gain, the education levels more
const s = Grow.stepCost(G, "32101.01", "31301.01");
assert.equal(s.cost, Grow.COST.move + Grow.COST.ladder + s.gap.points + Grow.COST.edu * s.gap.edu);
assert.ok(s.gap.skills.every((k) => k.to > k.from && k.to <= 5 && k.from >= Grow.UNLISTED), "only skills whose rating goes up are counted");
assert.equal(Grow.gap(G, "31301.01", "31301.01").points, 0, "nothing to learn to stay");
assert.equal(Grow.cheapestPath(G, "31301.01", "31301.01").steps.length, 0);
assert.equal(Grow.cheapestPath(G, "99999.99", "31301.01"), null, "an unknown occupation has no path");

// doors: the moves up come first
const d = Grow.doors(G, T("cashier"), 20);
assert.ok(d.length > 0 && d[0].up && d[0].code === "62010.00", "from Cashiers, the first door is Retail sales supervisors");
assert.ok(d.findIndex((x) => !x.up) > d.findLastIndex((x) => x.up), "every move up comes before every side step");

// pay: an hourly wage becomes a full-time year of 2,080 hours; Quebec has its own outlook
assert.equal(Grow.yearly({ median: 30, per: "hour" }), 62400);
assert.equal(Grow.yearly({ median: 84000, per: "year" }), 84000);
const mk = nl.marketOf(market, "62010", "QC");
assert.ok(mk && mk.wage && mk.wage.median > 0 && mk.outlook, "retail sales supervisors have a wage and an outlook in Quebec");

// speed: the map and a path are quick enough for a browser
let t0 = performance.now(); Grow.build(lib, { titleToNoc }); const tb = performance.now() - t0;
t0 = performance.now(); Grow.cheapestPath(G, T("cashier"), T("industrial engineer")); const tp = performance.now() - t0;
assert.ok(tb < 3000 && tp < 1000, `build ${Math.round(tb)} ms, path ${Math.round(tp)} ms`);

console.log(`grow tests passed (${G.counts.supervises} supervises, ${G.counts.experience} experience, ${G.counts.ladder} next level, ${G.counts.similar} similar links)`);

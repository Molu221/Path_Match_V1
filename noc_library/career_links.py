"""career_links.py - the career moves the government itself describes, for Grow.

OaSIS lists, for each occupation, its employment requirements: one sentence per requirement, such as
"Several years of experience as a retail salesperson are usually required." or "Completion of a post-secondary
program ... or extensive experience as a dispatcher, production clerk or scheduling clerk is usually required."
Each "experience as <job>" names a job that leads to this occupation. This script reads those sentences, finds the
occupation of each job named (with the same title index as the rest of the site) and writes the links:

  docs/noc/career_links.json   {"meta": {...}, "links": [{"from": "64100.00", "to": "62010.00", "via": "retail salesperson",
                                                          "years": "several", "text": "<the sentence>"}, ...]}

Run on GitHub (the Open Government Portal cannot be reached from everywhere):
  python3 noc_library/career_links.py --download     downloads the English requirements file into noc_library/data/
  python3 noc_library/career_links.py                 builds docs/noc/career_links.json from that file

Contains information licensed under the Open Government Licence - Canada (OaSIS 2025, dataset 10ce43bd-fb58-4969-806b-4bffebc87bec).
"""
import csv
import io
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "noc_library"))
import noc_library as nl  # noqa: E402

DATASET = "10ce43bd-fb58-4969-806b-4bffebc87bec"
RESOURCE = "33b4ccb4-e725-4618-ab0b-f64c979ab9cc"
URLS = [
    f"https://open.canada.ca/data/dataset/{DATASET}/resource/{RESOURCE}/download/employment-requirements_oasis_2025_v1.0.csv",
]
API = "https://open.canada.ca/data/api/3/action/package_show?id=" + DATASET
UA = "Mozilla/5.0 (compatible; path-match-grow; +https://github.com/Molu221/Path_Match_V1)"
RAW = ROOT / "noc_library" / "data" / "employment-requirements_oasis_2025_en.csv"
OUT = ROOT / "docs" / "noc" / "career_links.json"
CODE_RE = re.compile(r"^\d{5}\.\d{2}$")


def download():
    urls = list(URLS)
    try:
        req = urllib.request.Request(API, headers={"User-Agent": UA, "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=60) as r:
            for res in json.load(r)["result"]["resources"]:
                u = res.get("url", "")
                if "employment-requirements" in u and "2025" in u and not re.search(r"[-_]fr\b|_fr\.", u):
                    urls.insert(0, u)
    except Exception as e:  # noqa: BLE001 - the fixed address still works
        print(f"portal listing not available ({e}); using the fixed address")
    last = None
    for i in range(4):
        url = urls[i % len(urls)]
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/csv,*/*"})
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            RAW.parent.mkdir(parents=True, exist_ok=True)
            RAW.write_bytes(data)
            print(f"downloaded {len(data):,} bytes from {url}")
            return
        except Exception as e:  # noqa: BLE001
            last = e
            print(f"try {i + 1} failed: {e}")
            time.sleep(5 * (i + 1))
    raise SystemExit(f"could not download the employment requirements: {last}")


def read_rows():
    """[(profile code, sentence)] from the raw file, whatever its exact column names."""
    raw = RAW.read_bytes()
    for enc in ("utf-8-sig", "cp1252", "latin-1"):
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    rows = list(csv.reader(io.StringIO(text)))
    head, body = rows[0], rows[1:]
    code_col = next(i for i in range(len(head)) if sum(1 for r in body[:200] if i < len(r) and CODE_RE.match(r[i].strip())) > 100)
    # the sentence: the column with the longest text on average
    text_col = max((i for i in range(len(head)) if i != code_col),
                   key=lambda i: sum(len(r[i]) for r in body[:300] if i < len(r)))
    print(f"columns: {head}; code = {head[code_col]!r}, text = {head[text_col]!r}; {len(body)} rows")
    return [(r[code_col].strip(), r[text_col].strip()) for r in body if len(r) > max(code_col, text_col) and CODE_RE.match(r[code_col].strip())]


# "experience as a dispatcher, production clerk or scheduling clerk", "experience as an electrician",
# "experience in a related occupation" (no job named: skipped), "experience as a supervisor in ..." (kept)
EXP_RE = re.compile(r"(?P<years>several|one|two|three|four|five|six|seven|eight|ten|\d+|a minimum of [^ ]+|at least [^ ]+|extensive|considerable)?"
                    r"[^.;]{0,40}?experience (?:working )?as (?:an? |the )?(?P<jobs>[^.;()]+)", re.I)
STOP_AT = re.compile(r"\b(?:is|are|may|usually|required|in (?:a|an|the|this|that|related)|within|with|for|including|and/or experience)\b.*$", re.I)


def jobs_in(phrase):
    """'a dispatcher, production clerk or scheduling clerk is usually required' -> ['dispatcher', 'production clerk', 'scheduling clerk']"""
    phrase = STOP_AT.sub("", phrase).strip(" ,")
    parts = re.split(r",\s*|\s+or\s+|\s+and\s+", phrase)
    out = []
    for p in parts:
        p = re.sub(r"^(?:an?|the)\s+", "", p.strip(), flags=re.I).strip(" ,")
        if 2 < len(p) < 60 and not re.search(r"\b(occupation|position|field|role|capacity)s?\b", p, re.I):
            out.append(p)
    return out


def build():
    lib = nl.load(str(ROOT / "docs" / "noc" / "noc_library.lite.json"))
    links, seen, unresolved = [], set(), {}
    rows = read_rows()
    for code, text in rows:
        if code not in lib["profiles"]:
            continue
        for m in EXP_RE.finditer(text):
            years = (m.group("years") or "").lower()
            for job in jobs_in(m.group("jobs")):
                hit = nl.noc_for_title(lib, job)
                src = hit.get("code") if hit else None
                if not src:
                    unresolved[job] = unresolved.get(job, 0) + 1
                    continue
                if src == code or src[:5] == code[:5]:
                    continue
                key = (src, code)
                if key in seen:
                    continue
                seen.add(key)
                links.append({"from": src, "to": code, "via": job, "years": years, "how": hit.get("how"), "text": text})
    links.sort(key=lambda l: (l["to"], l["from"]))
    meta = {
        "source": "OaSIS 2025, employment requirements (Employment and Social Development Canada), dataset " + DATASET,
        "licence": "Contains information licensed under the Open Government Licence - Canada.",
        "rows": len(rows), "links": len(links), "occupations_with_links": len({l["to"] for l in links}),
        "jobs_not_found": sorted(unresolved, key=lambda k: -unresolved[k])[:80],
        "built": time.strftime("%Y-%m-%d"),
    }
    OUT.write_text(json.dumps({"meta": meta, "links": links}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(links)} links into {meta['occupations_with_links']} occupations; {len(unresolved)} job names not found")
    for j in meta["jobs_not_found"][:25]:
        print("  not found:", j, unresolved[j])


if __name__ == "__main__":
    if "--download" in sys.argv:
        download()
    if RAW.exists():
        build()
    else:
        raise SystemExit(f"{RAW} is missing: run with --download first (on GitHub)")

# Source health
- Refresh of 2026-12-23 17:51 UTC: **14,574 postings** in the daily feed (13,217 the run before).
- Sources: **13 working**, 2 partly, 0 broken, 2 off.
- Postings older than 90 days: 21% (520 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 48,556 lines from 6,497 postings (23.5% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Workday | **partly** | 1,353 | 1,005 | 48 | 1,185 | 7% | 4,132 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 1,182 | 70% | 2,278 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Adzuna | working | 3,714 | 3,262 |  | 3,108 | 0% | 500 |  |
| SmartRecruiters | working | 3,072 | 3,029 |  | 2,348 | 25% | 2,190 |  |
| Workable | working | 2,071 | 2,083 |  | 1,182 | 70% | 2,278 |  |
| Job Bank | working | 1,819 | 1,660 |  | 1,618 | 0% | 0 |  |
| Greenhouse | working | 1,692 | 1,702 |  | 1,532 | 30% | 4,193 |  |
| Lever | working | 1,124 | 1,130 |  | 1,070 | 33% | 3,975 |  |
| Jooble | working | 930 | 932 |  | 397 | 5% | 275 |  |
| Ashby | working | 779 | 780 |  | 775 | 26% | 4,442 |  |
| BambooHR | working | 757 | 757 |  | 708 | 33% | 4,288 |  |
| Breezy | working | 520 | 547 |  | 346 | 5% | 1,649 |  |
| Recruitee | working | 203 | 203 |  | 193 | 73% | 2,631 |  |
| Teamtailor | working | 130 | 132 |  | 112 | 43% | 3,501 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

# Source health
- Refresh of 2026-12-31 18:37 UTC: **12,353 postings** in the daily feed (12,197 the run before).
- Sources: **12 working**, 2 partly, 1 broken, 2 off.
- Postings older than 90 days: 30% (691 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 50,002 lines from 7,020 postings (23.4% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Adzuna | **BROKEN** | 0 | 0 | 75 | 0 |  |  |  |
| Workday | **partly** | 1,412 | 1,125 | 54 | 1,260 | 5% | 3,699 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 2,062 | 65% | 2,130 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Workable | working | 3,334 | 3,313 |  | 2,062 | 65% | 2,130 |  |
| SmartRecruiters | working | 3,260 | 3,241 |  | 2,513 | 27% | 2,082 |  |
| Greenhouse | working | 1,743 | 1,746 |  | 1,583 | 32% | 4,193 |  |
| Job Bank | working | 1,692 | 1,694 |  | 1,478 | 0% | 0 |  |
| Jooble | working | 935 | 932 |  | 401 | 6% | 275 |  |
| Lever | working | 926 | 952 |  | 877 | 42% | 3,399 |  |
| Ashby | working | 826 | 833 |  | 819 | 26% | 4,473 |  |
| BambooHR | working | 790 | 791 |  | 726 | 37% | 4,261 |  |
| Breezy | working | 496 | 486 |  | 326 | 6% | 1,729 |  |
| Recruitee | working | 202 | 203 |  | 192 | 74% | 2,632 |  |
| Teamtailor | working | 134 | 137 |  | 116 | 44% | 3,477 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

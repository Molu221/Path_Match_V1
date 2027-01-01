# Source health
- Refresh of 2027-01-01 18:49 UTC: **14,320 postings** in the daily feed (12,353 the run before).
- Sources: **12 working**, 3 partly, 0 broken, 2 off.
- Postings older than 90 days: 26% (692 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 48,315 lines from 6,863 postings (23.2% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Job Bank | **partly** | 1,383 | 1,692 | 1 | 1,041 | 0% | 0 |  |
| Workday | **partly** | 778 | 1,412 | 66 | 698 | 10% | 3,837 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 2,059 | 66% | 2,120 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Adzuna | working | 3,684 | 0 |  | 2,974 | 0% | 500 |  |
| Workable | working | 3,334 | 3,334 |  | 2,059 | 66% | 2,120 |  |
| SmartRecruiters | working | 3,248 | 3,260 |  | 2,500 | 27% | 2,090 |  |
| Greenhouse | working | 1,744 | 1,743 |  | 1,584 | 32% | 4,193 |  |
| Jooble | working | 939 | 935 |  | 419 | 5% | 275 |  |
| Lever | working | 905 | 926 |  | 856 | 43% | 3,364 |  |
| Ashby | working | 826 | 826 |  | 819 | 26% | 4,473 |  |
| BambooHR | working | 787 | 790 |  | 725 | 37% | 4,258 |  |
| Breezy | working | 506 | 496 |  | 335 | 6% | 1,723 |  |
| Recruitee | working | 204 | 202 |  | 194 | 73% | 2,629 |  |
| Teamtailor | working | 134 | 134 |  | 116 | 44% | 3,477 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

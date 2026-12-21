# Source health
- Refresh of 2026-12-21 20:11 UTC: **12,643 postings** in the daily feed (12,999 the run before).
- Sources: **12 working**, 3 partly, 0 broken, 2 off.
- Postings older than 90 days: 23% (512 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 43,908 lines from 5,830 postings (23.6% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Job Bank | **partly** | 1,126 | 1,913 | 5 | 1,004 | 0% | 0 |  |
| Workday | **partly** | 507 | 475 | 82 | 438 | 9% | 3,643 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 1,154 | 69% | 2,294 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Adzuna | working | 3,503 | 3,702 |  | 2,558 | 0% | 500 |  |
| SmartRecruiters | working | 3,039 | 2,951 |  | 2,330 | 25% | 2,161 |  |
| Workable | working | 2,089 | 1,957 |  | 1,154 | 69% | 2,294 |  |
| Greenhouse | working | 1,708 | 1,674 |  | 1,541 | 30% | 4,193 |  |
| Lever | working | 1,158 | 1,133 |  | 1,110 | 32% | 3,956 |  |
| Jooble | working | 933 | 933 |  | 381 | 4% | 275 |  |
| Ashby | working | 779 | 767 |  | 776 | 25% | 4,328 |  |
| BambooHR | working | 754 | 611 |  | 698 | 32% | 4,391 |  |
| Breezy | working | 477 | 447 |  | 347 | 6% | 1,585 |  |
| Recruitee | working | 204 | 207 |  | 194 | 72% | 2,632 |  |
| Teamtailor | working | 129 | 128 |  | 112 | 43% | 3,501 |  |
| The Muse | off |  | 0 |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

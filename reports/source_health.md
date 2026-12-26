# Source health
- Refresh of 2026-12-26 16:50 UTC: **13,338 postings** in the daily feed (13,535 the run before).
- Sources: **13 working**, 2 partly, 0 broken, 2 off.
- Postings older than 90 days: 22% (526 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 48,206 lines from 6,437 postings (23.8% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Workday | **partly** | 1,524 | 1,309 | 47 | 1,362 | 7% | 3,742 | HTTP 429 |
| Workable jobs | **partly** | 200 | 0 | 2 | 1,190 | 70% | 2,274 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Adzuna | working | 3,637 | 3,699 |  | 2,850 | 0% | 500 |  |
| SmartRecruiters | working | 3,056 | 3,062 |  | 2,338 | 25% | 2,190 |  |
| Workable | working | 2,073 | 2,073 |  | 1,190 | 70% | 2,274 |  |
| Greenhouse | working | 1,685 | 1,686 |  | 1,525 | 31% | 4,193 |  |
| Lever | working | 989 | 1,048 |  | 936 | 37% | 3,574 |  |
| Jooble | working | 928 | 928 |  | 392 | 5% | 275 |  |
| Ashby | working | 784 | 784 |  | 780 | 26% | 4,420 |  |
| BambooHR | working | 744 | 744 |  | 694 | 34% | 4,257 |  |
| Job Bank | working | 705 | 1,363 |  | 631 | 0% | 0 |  |
| Breezy | working | 511 | 511 |  | 332 | 6% | 1,703 |  |
| Recruitee | working | 203 | 203 |  | 193 | 73% | 2,631 |  |
| Teamtailor | working | 133 | 133 |  | 115 | 42% | 3,502 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

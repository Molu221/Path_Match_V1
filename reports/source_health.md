# Source health
- Refresh of 2026-12-27 17:20 UTC: **13,526 postings** in the daily feed (13,338 the run before).
- Sources: **13 working**, 2 partly, 0 broken, 2 off.
- Postings older than 90 days: 27% (665 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 48,771 lines from 6,946 postings (22.6% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Workday | **partly** | 1,223 | 1,524 | 56 | 1,076 | 8% | 3,721 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 2,070 | 64% | 2,162 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Workable | working | 3,295 | 2,073 |  | 2,070 | 64% | 2,162 |  |
| SmartRecruiters | working | 3,236 | 3,056 |  | 2,503 | 26% | 2,115 |  |
| Adzuna | working | 2,983 | 3,637 |  | 2,265 | 0% | 500 |  |
| Greenhouse | working | 1,731 | 1,685 |  | 1,571 | 31% | 4,206 |  |
| Lever | working | 1,015 | 989 |  | 962 | 37% | 3,574 |  |
| Jooble | working | 928 | 928 |  | 390 | 5% | 275 |  |
| Ashby | working | 831 | 784 |  | 824 | 26% | 4,497 |  |
| BambooHR | working | 796 | 744 |  | 729 | 35% | 4,262 |  |
| Job Bank | working | 555 | 705 |  | 493 | 0% | 0 |  |
| Breezy | working | 511 | 511 |  | 332 | 6% | 1,703 |  |
| Recruitee | working | 203 | 203 |  | 193 | 73% | 2,631 |  |
| Teamtailor | working | 137 | 133 |  | 118 | 42% | 3,501 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

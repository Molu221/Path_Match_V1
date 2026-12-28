# Source health
- Refresh of 2026-12-28 21:27 UTC: **13,342 postings** in the daily feed (13,526 the run before).
- Sources: **13 working**, 2 partly, 0 broken, 2 off.
- Postings older than 90 days: 27% (666 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 47,663 lines from 6,677 postings (23.3% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Workday | **partly** | 708 | 1,223 | 75 | 619 | 8% | 3,662 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 2,073 | 63% | 2,164 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Workable | working | 3,299 | 3,295 |  | 2,073 | 63% | 2,164 |  |
| SmartRecruiters | working | 3,230 | 3,236 |  | 2,496 | 26% | 2,125 |  |
| Adzuna | working | 3,036 | 2,983 |  | 2,200 | 0% | 500 |  |
| Greenhouse | working | 1,734 | 1,731 |  | 1,573 | 31% | 4,208 |  |
| Job Bank | working | 1,063 | 555 |  | 873 | 0% | 0 |  |
| Lever | working | 972 | 1,015 |  | 920 | 40% | 3,446 |  |
| Jooble | working | 927 | 928 |  | 393 | 6% | 275 |  |
| Ashby | working | 833 | 831 |  | 826 | 26% | 4,489 |  |
| BambooHR | working | 796 | 796 |  | 729 | 35% | 4,262 |  |
| Breezy | working | 508 | 511 |  | 329 | 6% | 1,723 |  |
| Recruitee | working | 203 | 203 |  | 193 | 72% | 2,631 |  |
| Teamtailor | working | 137 | 137 |  | 118 | 42% | 3,501 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

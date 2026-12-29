# Source health
- Refresh of 2026-12-29 18:45 UTC: **13,174 postings** in the daily feed (13,342 the run before).
- Sources: **12 working**, 3 partly, 0 broken, 2 off.
- Postings older than 90 days: 28% (671 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 48,255 lines from 6,982 postings (22.8% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Adzuna | **partly** | 1,660 | 3,036 | 33 | 1,255 | 0% | 500 |  |
| Workday | **partly** | 1,186 | 708 | 56 | 1,047 | 7% | 3,929 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 2,084 | 65% | 2,162 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Workable | working | 3,303 | 3,299 |  | 2,084 | 65% | 2,162 |  |
| SmartRecruiters | working | 3,237 | 3,230 |  | 2,504 | 26% | 2,122 |  |
| Greenhouse | working | 1,743 | 1,734 |  | 1,583 | 31% | 4,208 |  |
| Job Bank | working | 1,447 | 1,063 |  | 1,208 | 0% | 0 |  |
| Lever | working | 968 | 972 |  | 917 | 40% | 3,475 |  |
| Jooble | working | 931 | 927 |  | 406 | 3% | 275 |  |
| Ashby | working | 832 | 833 |  | 825 | 26% | 4,479 |  |
| BambooHR | working | 785 | 796 |  | 723 | 36% | 4,262 |  |
| Breezy | working | 471 | 508 |  | 312 | 6% | 2,020 |  |
| Recruitee | working | 203 | 203 |  | 193 | 73% | 2,633 |  |
| Teamtailor | working | 136 | 137 |  | 117 | 42% | 3,500 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

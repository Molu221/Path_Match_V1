# Source health
- Refresh of 2026-12-30 18:23 UTC: **12,197 postings** in the daily feed (13,174 the run before).
- Sources: **12 working**, 2 partly, 1 broken, 2 off.
- Postings older than 90 days: 30% (679 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 49,328 lines from 6,893 postings (23.7% of the words).

## Needs a person

- Adzuna brought nothing this time (1660 postings the run before).


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Adzuna | **BROKEN** | 0 | 1,660 | 75 | 0 |  |  |  |
| Workday | **partly** | 1,125 | 1,186 | 55 | 1,014 | 6% | 3,707 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 2,089 | 66% | 2,155 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Workable | working | 3,313 | 3,303 |  | 2,089 | 66% | 2,155 |  |
| SmartRecruiters | working | 3,241 | 3,237 |  | 2,504 | 27% | 2,108 |  |
| Greenhouse | working | 1,746 | 1,743 |  | 1,586 | 31% | 4,206 |  |
| Job Bank | working | 1,694 | 1,447 |  | 1,501 | 0% | 0 |  |
| Lever | working | 952 | 968 |  | 903 | 41% | 3,447 |  |
| Jooble | working | 932 | 931 |  | 417 | 4% | 275 |  |
| Ashby | working | 833 | 832 |  | 826 | 26% | 4,489 |  |
| BambooHR | working | 791 | 785 |  | 727 | 36% | 4,260 |  |
| Breezy | working | 486 | 471 |  | 319 | 6% | 1,725 |  |
| Recruitee | working | 203 | 203 |  | 193 | 73% | 2,633 |  |
| Teamtailor | working | 137 | 136 |  | 118 | 43% | 3,477 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

# Source health
- Refresh of 2026-12-24 17:40 UTC: **13,618 postings** in the daily feed (14,574 the run before).
- Sources: **12 working**, 3 partly, 0 broken, 2 off.
- Postings older than 90 days: 22% (520 older than a year; the Jobs page hides them unless "Everything collected" is chosen).
- Repeated company and legal text removed: 45,972 lines from 6,042 postings (23.7% of the words).

No alerts.


| Source | Status | Postings | Before | Failed requests | On the site | Over 90 days | Median text | Note |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Job Bank | **partly** | 1,683 | 1,819 | 1 | 1,468 | 0% | 0 |  |
| Workday | **partly** | 774 | 1,353 | 72 | 694 | 8% | 3,493 | HTTP 429 |
| Workable jobs | **partly** | 200 | 200 | 2 | 1,186 | 71% | 2,263 |  |
| Job Bank open data | working | 58,346 | 58,346 |  |  |  |  |  |
| Adzuna | working | 3,719 | 3,714 |  | 2,853 | 0% | 500 |  |
| SmartRecruiters | working | 3,065 | 3,072 |  | 2,345 | 25% | 2,177 |  |
| Workable | working | 2,073 | 2,071 |  | 1,186 | 71% | 2,263 |  |
| Greenhouse | working | 1,684 | 1,692 |  | 1,525 | 31% | 4,190 |  |
| Lever | working | 1,096 | 1,124 |  | 1,043 | 33% | 3,938 |  |
| Jooble | working | 931 | 930 |  | 396 | 5% | 275 |  |
| Ashby | working | 781 | 779 |  | 777 | 26% | 4,421 |  |
| BambooHR | working | 743 | 757 |  | 693 | 34% | 4,248 |  |
| Breezy | working | 509 | 520 |  | 330 | 6% | 1,684 |  |
| Recruitee | working | 203 | 203 |  | 193 | 73% | 2,631 |  |
| Teamtailor | working | 133 | 130 |  | 115 | 42% | 3,502 |  |
| The Muse | off |  |  |  | 0 |  |  | switched off ("enabled": false in config/searches.json) |
| Careerjet | off |  |  |  | 0 |  |  | CAREERJET_API_KEY is not set |
Written by scripts/source-health.mjs after every refresh.

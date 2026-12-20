# NOC library: how often is a "closest title" right?

*Checked by hand on Dec 20, 2026 (Claude, for Loïg Glo). Data: the Job Bank daily postings of the Dec 18, 2026 refresh.*

Most Job Bank postings come with their official NOC code. The library only guesses when a posting has a title and no code:
an **exact title** is safe (it is an official title of one occupation); a **closest title** or **cleaned title** is the risky
part. On Dec 18 the daily feed had 1,714 postings with an occupation: 1,608 by exact title, 93 by closest title and 13 by
cleaned title. The 106 risky ones have **83 distinct titles**, and all 83 were checked against NOC 2021 (a full count,
not a sample).

| | Titles | Right | Wrong | Can't tell from the title | Right, 95% interval |
| --- | ---: | ---: | ---: | ---: | --- |
| Closest title | 71 | 60 (84.5%) | 9 | 2 | 74% to 91% |
| Cleaned title | 12 | 8 (66.7%) | 2 | 2 | 39% to 86% |
| **All** | **83** | **68 (81.9%)** | **11** | **4** | **72% to 89%** |

Leaving out the 4 titles that cannot be settled without the posting, 68 of 79 are right (86%, interval 77% to 92%).
The interval is the Wilson score interval: these 83 titles stand for the closest-title matches of any day, so the true rate
on another day is most likely in that range. Counted in postings rather than distinct titles, 16 of the 1,714 postings
with an occupation (0.9%) got a wrong one, and 4 more (0.2%) an occupation that cannot be settled from the title. Exact titles
were not re-checked here: they are official titles of one occupation, and the 100-title check of Nov 17 found them reliable.

## The 11 wrong ones

| Title | Library gave | Right occupation |
| --- | --- | --- |
| business development coach | 53201 Coaches (sports) | 11201 Business management consulting |
| logistics planner | 21202 Urban and land use planners | 13201 Production and transportation logistics coordinators |
| driver, livestock | 84120 Specialized livestock workers | 73300 Transport truck drivers |
| foreman/woman, concrete form builders - carpentry | 22212 Drafting technologists | 72013 Contractors and supervisors, carpentry trades |
| installation and repair technician - telecommunications | 22311 Electronic service technicians | 72205 / 72204 Telecommunications technicians and installers |
| mechanic, motor boats | 72410 Automotive service technicians | 72423 Motorcycle, all-terrain vehicle and other related mechanics |
| patrolman/woman - security | 42100 Police officers | 64410 Security guards |
| press operator - plastic manufacturing | 73401 Printing press operators | 94111 Plastics processing machine operators |
| production day labourer - manufacturing | 95104 Labourers in rubber and plastic products manufacturing | 95109 Other labourers in processing and manufacturing |
| sales director - retail | 62010 Retail sales supervisors | 60020 Retail and wholesale trade managers |
| testing, adjusting and balancing (TAB) technician for HVAC | 11201 Business management consulting | 22301 / 72402 HVAC technologists or mechanics |

**Can't tell from the title alone (4):** hand screen printer - textile manufacturing; "Refrigeration engineer | Residential and
commercial service"; body department technician - motor vehicle manufacturing; HVAC technician. Each has two defensible
occupations (for example an HVAC technician can be a technologist who designs or a mechanic who services).

## What goes wrong, and what would fix it

1. **The industry after the dash is ignored.** "press operator - *plastic manufacturing*", "patrolman/woman - *security*",
   "sales director - *retail*": the main words win and the industry that settles the question is dropped. Fix: when two
   occupations are close, prefer the one whose name or titles contain the industry word.
2. **One generic word decides.** "coach", "planner", "form" (in "concrete form builders") pull the title to an unrelated
   occupation. Fix: never accept a closest title on one shared generic word.
3. **A level word changes the occupation.** "director" is a manager (TEER 0), not a supervisor. Fix: map director,
   manager and head to TEER 0 when the field matches.

Every card already says which occupation was used and offers the paste box, so a wrong guess is visible and fixable by the user.

## Re-run it

```
node tools/noc_accuracy.mjs --file test/fixtures/noc_closest_83.json --show
```
`test/fixtures/noc_closest_83.json` holds every title, what the library gave, the right codes and the verdict.
`npm test` fails if a change to the library makes fewer than 68 of them right or more than 11 wrong.

# DIE-018 — Diet plans list

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | DIE-002, DIE-013 (route), FND-013 (list component) |
| FRD reference | Dietitian.txt 8, 8.1; DEVELOPMENT_PLAN 5.A.5 |

**ERP guide v2 (2026-12-15)** — `portal.diet_plans.plans` lists the dietitian's patients who had a dietitian consult.

**Description** — Page `/diet-plans` listing consult-qualified care-team patients with plan status, last published, daily calories versus target and an Open action; chips All/Not set/Draft/Published and search by name or ID.

**Acceptance criteria**
- AC-1 Given the list, Then columns are Patient (name with FXO-NNNN), Plan Status, Last Published (date and time or "—"), Daily Calories, Open.
- AC-2 Given status, Then badge Not set (grey), Draft (amber), Published (green). A consult patient with no plan record is Not set (OD-new-D5 for patients with no targets: still listed, status Not set).
- AC-3 Given Daily Calories, Then it shows planned calories per day vs target, for example "1,760 / 1,800 kcal" (thousand separators per locale); when days differ (same-every-day off), the value shown is Monday's total; with no plan "—" / target or "— / 1,800 kcal" when only the plan is missing; without target "1,760 kcal".
- AC-4 Given filters, Then chips All (default), Not set, Draft, Published work exclusively with the search box (name or ID, case-insensitive, as the user types), combined with AND.
- AC-5 Given only care-team patients with a dietitian consult in assigned clinics are returned (DIE-002); no others, regardless of filters.
- AC-6 Given Open is clicked (or row click), Then the plan builder opens at `/diet-plans/[patientId]`.
- AC-7 Given an empty result, Then "No patients match these filters." (when filtered) or "No patients with a dietitian consult yet." (no eligible patients).
- AC-8 Given default sort "Last updated on" descending and pager 20/100/500/2500 with "N of M" footer (FRD 2.4).
- AC-9 Given a published plan with an unpublished draft over it, Then the list status shows "Draft" and Daily Calories show the draft vs target; Last Published shows the live version date (the live plan stays published in the app; confirm display with BA - OD-new-D7: whether to show both).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: DIE-002 scope server-side
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter: `listPlans` (DIE-025)
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PLANS_TITLE | Diet plans | Page heading |
| DIET_PLANS_SUBTITLE | Meal plans for patients who had a dietitian consult | Subtitle (proposed; FRD has none - BA to confirm) |
| DIET_PLANS_PATIENT_COLUMN | Patient | Column |
| DIET_PLANS_STATUS_COLUMN | Plan Status | Column |
| DIET_PLANS_LAST_PUBLISHED_COLUMN | Last Published | Column |
| DIET_PLANS_DAILY_CALORIES_COLUMN | Daily Calories | Column |
| DIET_PLANS_OPEN_BUTTON | Open | Action |
| DIET_PLANS_DAILY_CALORIES_VALUE | {planned} / {target} kcal | Cell |
| DIET_PLANS_FILTER_ALL_CHIP | All | Chip |
| DIET_PLANS_FILTER_NOT_SET_CHIP | Not set | Chip |
| DIET_PLANS_FILTER_DRAFT_CHIP | Draft | Chip |
| DIET_PLANS_FILTER_PUBLISHED_CHIP | Published | Chip |
| DIET_PLANS_SEARCH_PLACEHOLDER | Search by name or ID | Search |
| DIET_PLANS_EMPTY_FILTERED | No patients match these filters. | Empty |
| DIET_PLANS_EMPTY | No patients with a dietitian consult yet. | Empty |
| existing: DIET_PLAN_STATUS_*_BADGE (DIE-011), COMMON_PAGER_*, COMMON_SEARCH_* | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-018-01 | Component | P0 | Patient Anita Rao FXO-0042 Published 05 Dec 2026 10:30, 1760/1800 | Render | All five columns correct | AC-1,3 |
| TC-DIE-018-02 | Component | P1 | Plans Not set, Draft, Published | Render | Grey, amber, green badges with text | AC-2 |
| TC-DIE-018-03 | Unit | P1 | Same-every-day off; Mon 1760, Tue 1500; target 1800 | Format | "1,760 / 1,800 kcal" | AC-3 |
| TC-DIE-018-04 | E2E | P1 | 6 patients mixed | Click Draft chip then search "anita" | Only draft rows matching | AC-4 |
| TC-DIE-018-05 | Authz | P0 | Non-consult care-team patient; consult patient of other dietitian | Load | Neither listed | AC-5 |
| TC-DIE-018-06 | E2E | P1 | — | Click Open | /diet-plans/FXO-0042 | AC-6 |
| TC-DIE-018-07 | Component | P2 | Filter with no match; no eligible patients | Render | Respective empty messages | AC-7 |
| TC-DIE-018-08 | Component | P2 | 25 plans | Pager 20 then 100 | "20 of 25"; "25 of 25" | AC-8 |
| TC-DIE-018-09 | Component | P2 | Published + newer draft | Render | Status Draft; Last Published = live date | AC-9 |
| TC-DIE-018-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24, step 1 of the diet plan work)
- Diet plans list built on `portal.diet_plans.plans`: Patient (name and ID), Plan status badge, Last published, Daily calories (planned / target kcal, with the dash forms), Open. The All / Not set / Draft / Published chips and the search box work together and the ERP filters, searches and pages (20 a page, Previous and Next). A published plan with a newer draft waiting shows a Draft waiting badge beside Published (OD-new-D7 default; confirm with BA). Not built: the 20/100/500/2500 page-size buttons (the ERP allows at most 50 a page). Tests TC-DIE-018-01 to 05, TC-DIE-025-10, 11. Not checked in a browser or against the real ERP.

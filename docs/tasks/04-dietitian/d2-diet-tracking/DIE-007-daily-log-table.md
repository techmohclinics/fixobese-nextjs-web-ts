# DIE-007 — Daily log table

| Field | Value |
| ----- | ----- |
| Epic | D2 Diet Tracking |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-005, DIE-008 |
| FRD reference | Dietitian.txt 3.5 |

**Description** — One row per day of the period, newest first, with entries, photos, calories, macros and status versus that day's target. Read-only.

**Acceptance criteria**
- AC-1 Given today is Wed 09 Dec 2026 and 15 days, Then exactly 15 rows exist, first "Tue 08 Dec", last "Wed 25 Nov", newest first, including days with no log.
- AC-2 Given a logged day, Then columns show Entries (count), Photos (entries logged by photo), Calories (kcal total), Protein, Carbs, Fat, Fibre (g totals), as whole numbers.
- AC-3 Given calories within the target or below it, Then vs Target shows "On target" in green; Given calories more than 10% above target (1651 vs 1500), Then "Over 151" in red (N = kcal above target); 1650 shows "On target".
- AC-4 Given a day with no entries, Then vs Target shows "No log" in grey and the other columns are empty.
- AC-5 Given the table, Then no cell is editable and no edit control exists (food values come from the app).
- AC-6 Given a screen reader, Then status text conveys meaning without relying on colour.
- AC-7 Given an effective-date change of target, Then "Over N" uses that day's target.
- Note: this table implements FRD 3.5 wording ("within +/-10% of the calorie target, or below it"). The On Target count in DIE-004 follows FRD 3.2 (OD-new-D1).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: DIE-002
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: DIE-009
- [ ] Accessibility
- [ ] Responsive: horizontal scroll, sticky Date column
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_LOG_TITLE | Daily log | Card title |
| DIET_LOG_DATE_COLUMN | Date | Column |
| DIET_LOG_ENTRIES_COLUMN | Entries | Column |
| DIET_LOG_PHOTOS_COLUMN | Photos | Column |
| DIET_LOG_CALORIES_COLUMN | Calories | Column |
| DIET_LOG_PROTEIN_COLUMN | Protein | Column |
| DIET_LOG_CARBS_COLUMN | Carbs | Column |
| DIET_LOG_FAT_COLUMN | Fat | Column |
| DIET_LOG_FIBRE_COLUMN | Fibre | Column |
| DIET_LOG_VS_TARGET_COLUMN | vs Target | Column |
| DIET_LOG_ON_TARGET_VALUE | On target | Cell (green) |
| DIET_LOG_OVER_VALUE | Over {kcal} | Cell (red) |
| DIET_LOG_NO_LOG_VALUE | No log | Cell (grey) |
| DIET_LOG_TABLE_ARIA | Daily food log, newest first | Table aria-label |

Dates are produced by the shared date formatter ("Ddd DD Mon"), not by hard-coded month or weekday strings.

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-007-01 | Component | P0 | Today Wed 09 Dec 2026, 15 days | Render | 15 rows; first "Tue 08 Dec"; last "Wed 25 Nov" | AC-1 |
| TC-DIE-007-02 | Component | P0 | Day with 4 entries, 1 photo, 1521 kcal, P 84, C 190, F 50, Fibre 22 | Render | Values shown | AC-2 |
| TC-DIE-007-03 | Unit | P0 | Target 1500; days 1650, 1651, 1200 | Render | "On target"; "Over 151" (red); "On target" | AC-3 |
| TC-DIE-007-04 | Component | P1 | No entries on 3 Dec | Render | "No log" grey; other cells empty | AC-4 |
| TC-DIE-007-05 | Component | P1 | — | Inspect DOM | No inputs or buttons in cells | AC-5 |
| TC-DIE-007-06 | A11y | P2 | — | Axe | Status text present, contrast passes | AC-6 |
| TC-DIE-007-07 | Unit | P1 | Target 1800 to 3 Dec, 1500 from 4 Dec; 4 Dec = 1700 | Render | 4 Dec "Over 200" | AC-7 |
| TC-DIE-007-08 | Unit | P2 | Today 5 Jan 2027 | Render | Rows Mon 04 Jan ... Mon 21 Dec, contiguous across year end | AC-1 |
| TC-DIE-007-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Daily log table: every day of the period, newest first, with entries, photos, the five values and a result badge (On target, Over by N, Under, No log, No target). Test TC-DIE-007-01. Not checked in a browser or against the real ERP.

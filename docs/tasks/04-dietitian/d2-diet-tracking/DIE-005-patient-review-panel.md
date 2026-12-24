# DIE-005 — Patient review panel

| Field | Value |
| ----- | ----- |
| Epic | D2 Diet Tracking |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-004, DIE-008, DIE-013 (navigation target) |
| FRD reference | Dietitian.txt 3.3 |

**Description** — Panel below the table for the selected patient: title, subtitle, status badge, "Adjust plan" button opening Macro targets with that patient preselected, four summary tiles.

**Scope** — In: panel, tiles, navigation to `/macro-targets?patient=<id>`. Out: charts (DIE-006) and daily log (DIE-007), which render below the panel.

**Acceptance criteria**
- AC-1 Given patient "Anita Rao" selected and 15 days, Then the title is "Anita Rao · last 15 days".
- AC-2 Given target set by "Raj Chauhan", 12 logged days, 5 photo logs, Then the subtitle is "Personalised target set by Raj Chauhan · logged 12/15 days · 5 photo logs". The dietitian name is the one who saved the target effective on the last day of the window.
- AC-3 Given the status, Then the badge matches the table (DIE-004 AC-4).
- AC-4 Given "Adjust plan" is clicked, Then Macro targets opens with this patient preselected (DIE-013).
- AC-5 Given tiles, Then: "Avg calories" "1521 / 1500 kcal"; "Days on target (±10%)" "9 of 12" (on target of logged days); "Days over target" "3"; "Avg protein" "84 / 90 g" (average over logged days).
- AC-6 Given the selection or period changes, Then the panel updates (title shows the new N) and keyboard focus is not lost.
- AC-7 Given no target is saved (OD-new-D2), Then the subtitle uses the no-target variant, tiles show averages without target and "—" for counts, and "Adjust plan" stays enabled so the dietitian can set one.
- AC-8 Given zero logged days, Then tiles show "—" and "0 of 0" is never displayed.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: panel data scoped via DIE-002
- [ ] Audit: N/A
- [ ] Notifications: N/A
- [ ] API adapter: DIE-009
- [ ] Accessibility: region labelled by title
- [ ] Responsive: tiles 4-up, 2-up, 1-up
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_REVIEW_TITLE | {patient} · last {days} days | Panel title |
| DIET_REVIEW_SUBTITLE | Personalised target set by {dietitian} · logged {logged}/{days} days · {photos} photo logs | Subtitle |
| DIET_REVIEW_SUBTITLE_NO_TARGET | No personalised target saved yet · logged {logged}/{days} days · {photos} photo logs | Subtitle variant |
| DIET_REVIEW_ADJUST_PLAN_BUTTON | Adjust plan | Button |
| DIET_REVIEW_TILE_AVG_CALORIES_LABEL | Avg calories | Tile |
| DIET_REVIEW_TILE_DAYS_ON_TARGET_LABEL | Days on target (±10%) | Tile |
| DIET_REVIEW_TILE_DAYS_OVER_LABEL | Days over target | Tile |
| DIET_REVIEW_TILE_AVG_PROTEIN_LABEL | Avg protein | Tile |
| DIET_REVIEW_TILE_AVG_CALORIES_VALUE | {avg} / {target} kcal | Tile value |
| DIET_REVIEW_TILE_DAYS_ON_TARGET_VALUE | {onTarget} of {logged} | Tile value |
| DIET_REVIEW_TILE_AVG_PROTEIN_VALUE | {avg} / {target} g | Tile value |
| DIET_REVIEW_REGION_ARIA | Patient review | Region aria-label |
| existing: DIET_TRACKING_STATUS_*_BADGE, DIET_TRACKING_NO_VALUE (DIE-004) | — | Badge, empty value |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-005-01 | Component | P0 | Anita Rao, 15 days | Render | Title "Anita Rao · last 15 days" | AC-1 |
| TC-DIE-005-02 | Component | P0 | Target by Raj Chauhan, 12 days, 5 photos | Render | Subtitle exact | AC-2 |
| TC-DIE-005-03 | Component | P1 | 12/15 and 8/15 | Render | Committed; Partly logging | AC-3 |
| TC-DIE-005-04 | E2E | P0 | — | Click Adjust plan | URL /macro-targets?patient=FXO-0042, patient preselected | AC-4 |
| TC-DIE-005-05 | Component | P0 | Avg 1520.6/1500, 9 of 12 on target, 3 over, protein 84.2/90 | Render | "1521 / 1500 kcal", "9 of 12", "3", "84 / 90 g" | AC-5 |
| TC-DIE-005-06 | E2E | P1 | — | Change patient and period | Panel updates, title N changes | AC-6 |
| TC-DIE-005-07 | Component | P1 | No saved target | Render | No-target subtitle; counts "—"; Adjust enabled | AC-7 |
| TC-DIE-005-08 | Component | P2 | 0 logged | Render | Tiles "—" | AC-8 |
| TC-DIE-005-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Review panel built on `portal.diet_tracking.review`: patient name, who set the targets, and four tiles (average calories, average protein, days on target, days over). Not built: the "Adjust plan" button, because the Macro targets screen (DIE-013) does not exist yet. A patient with no dietitian consult shows the ERP's reason. Tests TC-DIE-005-01 to 03. Not checked in a browser or against the real ERP.

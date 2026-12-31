# DIE-014 — Target fields and validation

| Field | Value |
| ----- | ----- |
| Epic | D4 Macro targets |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-013, DIE-008, FND-004, FND-017 |
| FRD reference | Dietitian.txt 7.2 |

**Description** — The five numeric target fields with units, mandatory whole-number validation with the proposed ranges, and the soft macro-versus-calorie warning. Validation is shared client/server (single schema) so the API enforces the same bounds. Ranges live in one config file to change after OD-4.

**Acceptance criteria**
- AC-1 Given the form, Then fields are Calories (kcal), Protein (g), Carbohydrate (g), Fat (g), Fibre (g), each marked mandatory (*).
- AC-2 Given ranges, Then valid values are whole numbers: Calories 800–4000, Protein 20–300, Carbohydrate 20–500, Fat 10–200, Fibre 5–80. Boundary: 800 and 4000 pass; 799 and 4001 fail; 20 / 300 / 301 protein; 20 / 500 / 501 carbs; 10 / 200 / 201 fat; 5 / 80 / 81 fibre; 19 protein fails; 9 fat fails; 4 fibre fails.
- AC-3 Given empty, Then "This field is required." (mandatory) shows inline on that field; Save blocked.
- AC-4 Given decimals ("1500.5"), negatives, text, exponent ("1e3") or leading/trailing spaces, Then decimals/negatives/text/exponent show the whole-number message; whitespace is trimmed; thousands separators are not accepted. Pasting "1,800" is normalised to 1800 only if the formatter allows it (decision: reject with whole-number message; flagged).
- AC-5 Given calories from macros = 4 x protein + 4 x carbs + 9 x fat, differ from the calorie target by more than 15% (relative to the calorie target), Then a soft warning "Protein, carbohydrate and fat add up to {macroKcal} kcal, which differs from the calorie target by {percent}%." is shown; saving remains enabled. Example: 1500 kcal, P 90, C 180, F 50 = 360 + 720 + 450 = 1530 (2% diff) no warning; P 90, C 100, F 30 = 1030 (31.3% below) warning; exactly 15% (1275 vs 1500) no warning; 1274 warns.
- AC-6 Given the warning is dismissed or the user fixes values, Then it updates live; the warning is not shown while any of the four inputs is empty or invalid.
- AC-7 Given the API receives out-of-range values (client bypass), Then it rejects with field-level error codes mapped to the same messages and persists nothing.
- AC-8 Given ranges change after OD-4, Then only the config file and test boundaries change.
- Open question (OD-4): ranges are proposed defaults, pending client dietitian confirmation.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: schema applied in the same API as DIE-016
- [ ] Audit: N/A (fields only)
- [ ] Notifications: N/A
- [ ] API adapter: N/A
- [ ] Accessibility: label, unit, error and warning linked with aria-describedby; warning role=status
- [ ] Responsive
- [ ] Tests written
- [ ] Docs: range table

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TARGETS_CALORIES_LABEL | Calories | Field |
| DIET_TARGETS_PROTEIN_LABEL | Protein | Field |
| DIET_TARGETS_CARBS_LABEL | Carbohydrate | Field |
| DIET_TARGETS_FAT_LABEL | Fat | Field |
| DIET_TARGETS_FIBRE_LABEL | Fibre | Field |
| DIET_TARGETS_UNIT_KCAL | kcal | Unit |
| DIET_TARGETS_UNIT_G | g | Unit |
| DIET_TARGETS_CALORIES_HELPER | Daily calorie target in kcal. | Helper |
| DIET_TARGETS_PROTEIN_HELPER | Daily protein target in g. | Helper |
| DIET_TARGETS_CARBS_HELPER | Daily carbohydrate target in g. | Helper |
| DIET_TARGETS_FAT_HELPER | Daily fat target in g. | Helper |
| DIET_TARGETS_FIBRE_HELPER | Daily fibre target in g. | Helper |
| DIET_TARGETS_REQUIRED_ERROR | This field is required. | Validation |
| DIET_TARGETS_WHOLE_NUMBER_ERROR | Enter a whole number. | Validation |
| DIET_TARGETS_RANGE_ERROR | Enter a whole number between {min} and {max}. | Validation |
| DIET_TARGETS_MACRO_MISMATCH_WARNING | Protein, carbohydrate and fat add up to {macroKcal} kcal, which differs from the calorie target by {percent}%. | Soft warning |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-014-01 | Component | P0 | Patient selected | Read form | Five labelled fields with units and asterisks | AC-1 |
| TC-DIE-014-02 | Unit | P0 | Each field | Enter min, max, min-1, max+1 (800/4000/799/4001; 20/300/19/301; 20/500/19/501; 10/200/9/201; 5/80/4/81) | min and max accepted; others show "Enter a whole number between {min} and {max}." | AC-2 |
| TC-DIE-014-03 | Component | P0 | Clear all fields | Click Save | "This field is required." on five fields; no request sent | AC-3 |
| TC-DIE-014-04 | Component | P1 | Calories | Enter "1500.5", "-5", "abc", "1e3", " 1500 ", "1,800" | Whole-number error for first four and last; " 1500 " accepted trimmed | AC-4 |
| TC-DIE-014-05 | Unit | P0 | Calories 1500 | P90 C180 F50; P90 C100 F30; macro 1275; macro 1274 | No warning; warning "...1030 kcal ... 31%"; no warning; warning | AC-5 |
| TC-DIE-014-06 | Component | P1 | Warning shown | Fix to P90 C180 F50; clear carbs | Warning disappears; hidden while carbs empty; Save never disabled by warning | AC-6 |
| TC-DIE-014-07 | API | P0 | — | POST calories 4001 directly | 422 field error; DB unchanged | AC-7 |
| TC-DIE-014-08 | Unit | P2 | Config range changed in test | Run schema | Uses config values | AC-8 |
| TC-DIE-014-09 | A11y | P2 | Error shown | Screen reader | Error and warning announced; fields described | AC-1 |
| TC-DIE-014-LBL | Component | P1 | keys | Label check | Pass | all |

**Status transition notes** — UAT requires the client's dietitian to confirm the ranges (OD-4) before DONE.

## Completed (2026-12-24)
- Five fields with the ERP's ranges (shared with the diet templates master), whole numbers only, trimmed, with required, whole-number and range messages, and the live 4/4/9 soft warning (Save stays on). Tests TC-DIE-014-01 to 04 (`macro.test.ts`) and TC-DIE-014-10, 11. Not checked in a browser or against the real ERP.

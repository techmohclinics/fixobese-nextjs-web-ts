# DIE-015 — Apply template

| Field | Value |
| ----- | ----- |
| Epic | D4 Macro targets |
| Portal | Dietitian |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-014, DIE-026 |
| FRD reference | Dietitian.txt 7.3 |

**ERP guide v2 (2026-12-15)** — Applying a template copies its values in the browser; saving goes through `portal.nutrition.save_macro_targets` (capability `macro_target.edit`).

**Description** — Template dropdown fed by the Diet templates master and an "Apply template" button that copies the five values into the form for review. Nothing is persisted until Save targets.

**Acceptance criteria**
- AC-1 Given the Template dropdown, Then it lists all records of the Diet templates master by name (for example "1,400 kcal high-protein", "1,600 kcal balanced", "1,800 kcal vegetarian"), alphabetical, and reflects new/edited/deleted templates without page reload beyond a refetch on focus (a template saved in DIE-027 appears immediately).
- AC-2 Given a template is chosen and Apply template clicked, Then calories, protein, carbohydrate, fat and fibre fields are overwritten with the template's values and the message "Template applied — review, then save" is shown.
- AC-3 Given a template applied, Then no save request is sent; leaving the page without Save keeps the previous saved targets; the form is marked dirty (DIE-013 discard prompt applies).
- AC-4 Given fields with unsaved manual values, When Apply is clicked, Then they are replaced (no extra prompt; the message makes the change explicit).
- AC-5 Given the applied values violate the validation (template saved before ranges changed), Then the field errors show as in DIE-014 and Save is blocked until fixed.
- AC-6 Given no template chosen, Then Apply is disabled; given no patient selected the whole control is disabled.
- AC-7 Given no templates exist, Then the dropdown shows "No diet templates yet." and Apply is disabled.
- AC-8 Given a template is deleted in the master after being applied but before saving, Then the applied values remain in the form unchanged and saving still works (template is not referenced by the saved target).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: dietitian role reads templates; patient scope as DIE-013
- [ ] Audit: N/A (not persisted); the later save is audited (DIE-016)
- [ ] Notifications: N/A
- [ ] API adapter: template list via DIE-026 adapter
- [ ] Accessibility: message announced via role=status
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TARGETS_TEMPLATE_LABEL | Template | Field |
| DIET_TARGETS_TEMPLATE_PLACEHOLDER | Select a template | Placeholder |
| DIET_TARGETS_APPLY_TEMPLATE_BUTTON | Apply template | Button |
| DIET_TARGETS_TEMPLATE_APPLIED_TOAST | Template applied — review, then save | Message |
| DIET_TARGETS_TEMPLATE_EMPTY | No diet templates yet. | Empty dropdown |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-015-01 | Component | P0 | 3 templates | Open dropdown | Three names listed | AC-1 |
| TC-DIE-015-02 | E2E | P0 | Template "1,600 kcal balanced" 1600/90/200/55/25 | Choose and Apply | Fields = 1600, 90, 200, 55, 25; message exact | AC-2 |
| TC-DIE-015-03 | API | P0 | Same | Apply, reload page | No network write; saved targets unchanged | AC-3 |
| TC-DIE-015-04 | Component | P1 | Fields hold 1400 | Apply | Overwritten with template values | AC-4 |
| TC-DIE-015-05 | Component | P1 | Template with calories 700 (legacy) | Apply | Calories error 800–4000, Save blocked | AC-5 |
| TC-DIE-015-06 | Component | P1 | No template chosen; no patient | Inspect | Apply disabled | AC-6 |
| TC-DIE-015-07 | Component | P2 | Zero templates | Open dropdown | "No diet templates yet." | AC-7 |
| TC-DIE-015-08 | E2E | P1 | Applied; template deleted in Admin session | Save targets | Save succeeds with applied values | AC-8 |
| TC-DIE-015-09 | E2E | P1 | New template added via DIE-027 | Return to dropdown | New template present | AC-1 |
| TC-DIE-015-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Template dropdown (alphabetical, from the Diet templates master, loaded on open) and Apply template: fills the form, says "Template applied — review, then save.", saves nothing. The template name is sent only while the numbers still match the template; editing a number afterwards sends none (the ERP wants null for hand-edited values). Tests TC-DIE-015-01, 02. Not checked in a browser or against the real ERP.

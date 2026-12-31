# ADM-137 — Meal slots settings: view and edit (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | Nutrition settings (meal slots and photo scan) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | ERP C12 (nutrition settings; capability `settings.nutrition` exists, no endpoint documented; exact task id to confirm) |
| Depends on | ADM-136, FND-006, FND-012, FND-013, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 13.3, 15 (audit) |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Page 'Meal slots' for holders of `settings.nutrition` (Business Admin only per the ERP appendix; FRD 9.3 says Super-admin only, so these agree). Table with Meal name (mandatory, unique), Default time (used in the diet plan), Share of daily calories, Shown in Today (switch) and Order, seven default rows (ADM-136 lists them). The shares of active slots must add up to 100 % (validator ADM-136); the editor shows a live total. Save saves all rows together and records the change in the audit log (user, role, record, timestamp). The settings feed the diet plan and the app's Today screen, so a save affects all clinics. Whether admin roles other than Business Admin may view is Open question 5 (same as slots and medication settings). Built against a typed adapter and stub.

**Scope** — In: table, live total, validation, save, concurrency handling, audit expectation. Out: validator (ADM-136), photo scan (ADM-138).

**Acceptance criteria**
- AC-1 Given a holder of `settings.nutrition`, When the page opens, Then the seven slots are listed in Order with Meal name, Default time, Share (%), Shown in Today and Order, and a live 'Total {total}%' indicator.
- AC-2 Given the total is not 100, Then the indicator turns to the error state 'Shares must add up to 100%. Now {total}%.' and Save is blocked.
- AC-3 Given an empty or duplicate name, When Save is pressed, Then 'Enter a meal name.' or 'Meal names must be unique.' is shown on the row and nothing is sent.
- AC-4 Given valid values, When Save is pressed, Then the button is disabled while pending and 'Meal slots saved.' is shown only after the server confirms; the table refreshes from the server.
- AC-5 Given the server answers 409 CONFLICT or an error, Then the table keeps the user's values, the mapped message is shown and no success is displayed.
- AC-6 Given a user without `settings.nutrition`, Then the sidebar entry/route is not available and the server refuses read and write with 403.
- AC-7 Given a saved change, Then the audit log records user, role, record and timestamp (API test).
- AC-8 Given the settings cannot be loaded, Then 'Meal slots can't be loaded. Try again.' is shown and no defaults are displayed as saved.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_MEALSLOTS_TITLE | Meal slots | Page title |
| ADMIN_MEALSLOTS_NAME_COLUMN | Meal name | Column |
| ADMIN_MEALSLOTS_TIME_COLUMN | Default time | Column |
| ADMIN_MEALSLOTS_SHARE_COLUMN | Share of daily calories | Column |
| ADMIN_MEALSLOTS_SHOWN_COLUMN | Shown in Today | Column |
| ADMIN_MEALSLOTS_ORDER_COLUMN | Order | Column |
| ADMIN_MEALSLOTS_TOTAL_LABEL | Total {total}% | Indicator |
| ADMIN_MEALSLOTS_TOTAL_ERROR | Shares must add up to 100%. Now {total}%. | Indicator error |
| ADMIN_MEALSLOTS_NAME_REQUIRED_ERROR | Enter a meal name. | Inline |
| ADMIN_MEALSLOTS_NAME_DUPLICATE_ERROR | Meal names must be unique. | Inline |
| ADMIN_MEALSLOTS_TIME_ERROR | Enter a valid time. | Inline |
| ADMIN_MEALSLOTS_SAVE_BUTTON | Save meal slots | Button |
| ADMIN_MEALSLOTS_SAVED_TOAST | Meal slots saved. | Toast |
| ADMIN_MEALSLOTS_CONFLICT_ERROR | Someone else changed these slots. Reload and try again. | 409 |
| ADMIN_MEALSLOTS_LOAD_ERROR | Meal slots can't be loaded. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-137-01 | Component | P1 | Stub with 7 defaults | Open page | Rows in order; total 100% | AC-1 |
| TC-ADM-137-02 | Component | P0 | Change a share | Edit Lunch to 30 | Total 105; error; Save blocked | AC-2 |
| TC-ADM-137-03 | Component | P0 | Empty and duplicate names | Press Save | Row errors; no request | AC-3 |
| TC-ADM-137-04 | API | P0 | Slow stub | Save twice | One request; toast after confirm; refreshed | AC-4 |
| TC-ADM-137-05 | API | P0 | Stub 409 | Save | Values kept; message | AC-5 |
| TC-ADM-137-06 | Authz | P0 | Clinic Admin | Open route; call read/write | No entry; 403 | AC-6 |
| TC-ADM-137-07 | API | P1 | Staging when available | Save; read audit | Audit entry | AC-7 |
| TC-ADM-137-08 | Component | P1 | Stub 500 | Open page | Error; no defaults shown | AC-8 |
| TC-ADM-137-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

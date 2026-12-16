# ADM-132 — Patient custom foods list and unrealistic-value flag

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are not in the guide; no endpoint name yet) |
| Depends on | ADM-128, FND-013, FND-015 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 12, 15 (audit) |

**ERP guide v2 (2026-12-15)** — `portal.foods.custom_foods` lists a patient's custom foods (capability `food_log.view`); the unrealistic-value flag also appears in the activity feed (`custom_food.flagged`).

**Description** — 'Custom foods' section of the Food log tab: foods the patient typed because the nutrition API did not have them. They stay private to the patient and are not added to any database; staff only view them. Columns: Food name, Entered quantity and measure, Cal and macros, Date added, Times used. Flag values: a custom food with unrealistic values (the FRD example is more than 2,000 Cal per portion) is marked for the dietitian to check. The buttons 'Add to food database' and 'Keep private' are removed (no clinic food database). Flagged custom foods are recorded in the audit trail (FRD 15). Open question 22: who sets the flag (computed by the ERP, or the portal marks above a threshold) and is 2,000 Cal the confirmed limit? Admin only views; no edit or delete.

**Scope** — In: list, flag badge, sort, empty/error, read-only. Out: the flag's server-side threshold and audit (ERP).

**Acceptance criteria**
- AC-1 Given a patient with custom foods, Then the section lists Food name, Quantity and measure, Cal with P / C / F / Fibre, Date added (DD MMM YYYY) and Times used.
- AC-2 Given a custom food above the flag threshold (2,000 Cal per portion in the FRD example), Then a 'Check values' flag is shown on the row; a food at or below the threshold shows no flag.
- AC-3 Given no custom foods, Then 'No custom foods yet.' is shown.
- AC-4 Given the section, Then there are no add, edit, delete, 'Add to food database' or 'Keep private' controls, and the server refuses such writes from staff (403).
- AC-5 Given custom food names, Then they are rendered as escaped plain text.
- AC-6 Given the user lacks `food_log.view` or the patient is out of scope, Then the server answers 403 and the generic not-found state is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_CUSTOMFOODS_TITLE | Custom foods | Section title |
| ADMIN_CUSTOMFOODS_NAME_COLUMN | Food name | Column |
| ADMIN_CUSTOMFOODS_PORTION_COLUMN | Quantity and measure | Column |
| ADMIN_CUSTOMFOODS_CAL_COLUMN | Cal | Column |
| ADMIN_CUSTOMFOODS_MACROS_COLUMN | Macros | Column |
| ADMIN_CUSTOMFOODS_ADDED_COLUMN | Date added | Column |
| ADMIN_CUSTOMFOODS_USED_COLUMN | Times used | Column |
| ADMIN_CUSTOMFOODS_FLAG_BADGE | Check values | Flag badge |
| ADMIN_CUSTOMFOODS_EMPTY | No custom foods yet. | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-132-01 | Component | P1 | Stub with 3 foods | Open section | Columns correct | AC-1 |
| TC-ADM-132-02 | Unit | P1 | 2000 and 2001 Cal | Flag rule | Not flagged; flagged | AC-2 |
| TC-ADM-132-03 | Component | P2 | None | Open section | Empty text | AC-3 |
| TC-ADM-132-04 | Authz | P0 | Staff token | Call custom-food writes | 403; no controls | AC-4 |
| TC-ADM-132-05 | Component | P1 | Name '<script>' | Render | Escaped | AC-5 |
| TC-ADM-132-06 | Authz | P0 | No food_log.view | Call list | 403; not-found | AC-6 |
| TC-ADM-132-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — 'Custom foods' card at the bottom of the Food log tab, from `foods.custom_foods` through `GET /api/patients/<id>/custom-foods` (out of scope = 404). Columns: food name, quantity and measure, Cal, macros (P / C / F / Fibre in grams), date added (DD MMM YYYY), times used; newest first as the ERP sends them. The flag is the ERP's `flagged` (a portion above 2,000 kcal; this answers open question 22 for the threshold) and shows as a 'Check values' badge. Names are plain text. View only: the route has a GET and nothing else, and the card has no buttons. Empty state 'No custom foods yet.' and an error with Try again. The audit of flagged foods is the ERP's. Not checked in a browser.

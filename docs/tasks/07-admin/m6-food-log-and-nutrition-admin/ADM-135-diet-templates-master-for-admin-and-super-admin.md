# ADM-135 — Diet templates master for Admin and Super-admin

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (`portal.masters.diet_templates`, `save_diet_template`, `delete_diet_template` documented) |
| Depends on | DIE-026, DIE-027, FND-006, FND-012 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 9.3 and 13 (no food masters; diet templates stay); capability appendix `masters.diet_templates` |

**Scope change (2026-12-15)** — Admin / Support only; there is no Super-admin in this portal.

**Description** — The Diet templates master (starting macro targets) is built for the Dietitian in DIE-026 (list) and DIE-027 (add/edit dialog) and is shared: records added by Admin appear for the Dietitian. This task adds only the admin access: capability `masters.diet_templates` (Business Admin, Clinic Admin, Dietitian) opens the same screens from the admin portal, a sidebar entry or tab shown only for holders (the Figma admin sidebar has none: Open question 24, proposed under Clinic or inside 'Masters - Prescriptions'), and the admin tests. The Food FRD itself has no diet-template requirement (it removes the Foods and Measures masters, 13.1 and 13.2); the template ranges (calories 800 to 4000, protein 20 to 300, carbohydrate 20 to 500, fat 10 to 200, fibre 5 to 80 whole numbers; name at most 60) are in DIE-027. Delete of a template is never refused as in use (ERP).

**Scope** — In: admin route and menu entry, capability gating, reuse of DIE-026/027, cross-portal visibility test. Out: list and dialog (DIE-026, DIE-027).

**Acceptance criteria**
- AC-1 Given a holder of `masters.diet_templates`, When they open the diet templates route in the admin portal, Then the DIE-026 list is shown with the same data and behaviour as in the Dietitian portal.
- AC-2 Given a template added in the admin portal, Then it appears in the Dietitian portal list on next load.
- AC-3 Given a user without the capability (for example Counsellor), Then the sidebar entry is not drawn, the route redirects to Today and the server refuses the list with 403.
- AC-4 Given the admin dialog is saved with out-of-range values (for example calories 799), Then the DIE-027 inline errors are shown and nothing is saved.
- AC-5 Given a stale `modified`, Then the 409 CONFLICT message from the shared master framework is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_DIETTEMPLATES_NAV_LABEL | Diet templates | Sidebar entry or tab (proposed) |
| existing: DIET_TEMPLATES_TITLE | Diet templates | Page title (DIE-026) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-135-01 | E2E | P1 | Admin user | Open the route | DIE-026 list with data | AC-1 |
| TC-ADM-135-02 | E2E | P1 | Admin and Dietitian sessions | Create template as admin; open as dietitian | Visible | AC-2 |
| TC-ADM-135-03 | Authz | P0 | Counsellor without capability | Open route; call list | No entry; redirect; 403 | AC-3 |
| TC-ADM-135-04 | Component | P1 | Dialog | Save calories 799 | Inline error; no request | AC-4 |
| TC-ADM-135-05 | API | P1 | Two sessions | Save with stale modified | 409 mapped | AC-5 |
| TC-ADM-135-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — DIE-026 and DIE-027 (the Dietitian's list and dialog) are not built yet, so the master itself is built here as the shared screen: `/diet-templates` (menu item 'Diet templates' under Clinic, capability `masters.diet_templates`, built on the same `MasterPage` as the other masters; the Dietitian menu already points to the same address). `GET /api/masters/diet-templates` maps the ERP's `template` to the name; `POST` sends the ERP field names with `id` and `modified` on an edit, so a stale edit is 409 and shows the shared conflict message; `POST .../delete` is never refused as in use. The dialog checks the name (required, at most 60) and the five targets as whole numbers in the ERP's ranges (calories 800 to 4,000, protein 20 to 300, carbohydrate 20 to 500, fat 10 to 200, fibre 5 to 80) before sending; the route refuses anything outside them as well, and an ERP field error (for example a duplicate name) lands on the name field. Because the Dietitian portal will use the same address and routes, DIE-026 and DIE-027 only need their own visuals if they differ. Not tried against the real ERP (it writes). The menu placement (open question 24) is my proposal: under Clinic.

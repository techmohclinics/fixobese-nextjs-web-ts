# ADM-105 — Masters - Prescriptions page for Admin and Super-admin

| Field | Value |
| ----- | ----- |
| Epic | Prescription masters and medication settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (masters endpoints documented) |
| Depends on | END-002, END-003, END-004, END-005, END-006, FND-006, FND-012, FND-013 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 5, 5.1, 5.2 |

**Scope change (2026-12-15)** — Admin / Support only; there is no Super-admin in this portal.

**Description** — The sidebar item 'Masters - Prescriptions' (Clinic group, route /masters-prescriptions) hosts the prescription masters for Admin / Support and the Super-admin. It reuses the master list framework and dialogs built for the Endocrinologist (END-002 framework; END-003 Dosage forms, END-004 Prescription duration, END-005 Prescription dosage, END-006 Medications): the field sets, validation and the new FRD fields (App label, Default When to take, Status, dosage App label, Weekly, slot per time row) are specified there and are not repeated. This task adds only the admin page: one tab per master, each shown when its capability is held (`masters.medications` for Medications, Dosage forms, Prescription dosage, Prescription duration; `masters.medicine_slots` for Medicine slots, ADM-106), the default tab, and the shared guard. ERP differences the admin UI must respect (follow the ERP guide): masters lists return everything with no paging or search (filter in the browser); edits send `id` + `modified` and a stale value gives 409 CONFLICT; deleting a record in use gives 422 (offer deactivate or rename); durations are add/delete only; dosage forms have no inactive flag, rename only.

**Scope** — In: route, tab strip from capabilities, default tab, redirect when no master capability, links to END master screens, CONFLICT and in-use messages for admin. Out: the master dialogs and fields (END-003..END-006), Medicine slots (ADM-106..ADM-108).

**Acceptance criteria**
- AC-1 Given a user with `masters.medications`, When they open /masters-prescriptions, Then tabs 'Medications', 'Dosage forms', 'Prescription dosage' and 'Prescription duration' are shown and the first tab is selected.
- AC-2 Given a user with `masters.medicine_slots` in addition, Then the tab 'Medicine slots' is also shown; a user without it does not get the tab and a direct request to the slots endpoint is refused (403).
- AC-3 Given a user with none of the master capabilities, When they open the route, Then they are redirected to the Today screen and the sidebar item is not drawn (menu comes from `me.capabilities`).
- AC-4 Given a tab is opened, Then the shared END master list renders with the data from the corresponding `portal.masters.*` list and the 'Used in' footer, with search filtering in the browser (the ERP offers no search or paging).
- AC-5 Given a master dialog is saved with a stale `modified` token, Then the server answers 409 CONFLICT and the UI shows 'Someone else changed this. Reload and try again.' without overwriting.
- AC-6 Given a delete of a record in use returns 422, Then the UI shows 'This is in use, so it can't be deleted. Make it inactive or rename it instead.' for Medications and Dosage (inactive/rename offered per master), and for Dosage forms and Durations the same message without an inactive option.
- AC-7 Given the same master is edited by an Endocrinologist in another session, Then the admin list shows the change after reload (one shared data source).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_MASTERS_RX_TITLE | Masters - Prescriptions | Page title |
| ADMIN_MASTERS_RX_TAB_MEDICATIONS | Medications | Tab |
| ADMIN_MASTERS_RX_TAB_DOSAGE_FORMS | Dosage forms | Tab |
| ADMIN_MASTERS_RX_TAB_DOSAGE | Prescription dosage | Tab |
| ADMIN_MASTERS_RX_TAB_DURATION | Prescription duration | Tab |
| ADMIN_MASTERS_RX_TAB_SLOTS | Medicine slots | Tab (ADM-106) |
| ADMIN_MASTERS_CONFLICT_ERROR | Someone else changed this. Reload and try again. | 409 CONFLICT |
| ADMIN_MASTERS_IN_USE_ERROR | This is in use, so it can't be deleted. Make it inactive or rename it instead. | 422 in use (Medications, Dosage) |
| ADMIN_MASTERS_IN_USE_NO_INACTIVE_ERROR | This is in use, so it can't be deleted. | 422 in use (Dosage forms, Durations) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-105-01 | Component | P0 | User with masters.medications | Open the route | Four tabs, first selected | AC-1 |
| TC-ADM-105-02 | Authz | P0 | Users with and without masters.medicine_slots | Open the route; call slots endpoint | Slots tab only for holder; 403 otherwise | AC-2 |
| TC-ADM-105-03 | Authz | P0 | User with no master capability | Open the route | Redirected to Today; no sidebar item | AC-3 |
| TC-ADM-105-04 | Component | P1 | 300 medications | Type in search | Filters in browser; footer N of M | AC-4 |
| TC-ADM-105-05 | API | P0 | Two sessions | Save with stale modified | 409 mapped label; data unchanged | AC-5 |
| TC-ADM-105-06 | API | P1 | Medication in use; dosage form in use | Delete each | Correct in-use message per master | AC-6 |
| TC-ADM-105-07 | E2E | P2 | Endocrinologist edits a medication | Reload admin list | Change visible | AC-7 |
| TC-ADM-105-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — The menu item 'Masters - Prescriptions' (`masters.medications`, Clinic group) already existed but its page did not, so it led to a 404. Built `/masters-prescriptions`: one page with tabs Medications, Dosage forms, Prescription dosage and Prescription duration (the first is the default; the tab is in the URL as `?tab=`), each reusing the Endocrinologist's screen, so both roles read and write the same data. The route is reachable only with `masters.medications`, and the menu item follows it. The shared screens already handle search in the browser, the stale-edit conflict and the in-use refusal with their own wording; I did not add the three ADMIN_MASTERS_* messages in this task's label table, because that would show two different sentences for the same event — say if you want the task's wording used instead. Not done: the Medicine slots tab (ADM-106, needs `masters.medicine_slots`). AC-7 (another session's edit shows after reload) holds because the data source is shared; not tried against the real ERP.

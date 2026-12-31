# ADM-109 — Medication settings: view page (Admin read-only)

| Field | Value |
| ----- | ----- |
| Epic | Prescription masters and medication settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | None. ERP guide v5 (W13, 2026-12-22) added `portal.medication_settings.medication_settings` under `medication_settings.view` (Business Admin, Clinic Admin). |
| Depends on | FND-006, FND-012, SHR-009 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 1.3, 5.4 |

**Built (2026-12-23)** — `/medication-settings` reads `portal.medication_settings.medication_settings` through `GET /api/masters/medication-settings`; the menu item and page follow `medication_settings.view` (not `settings.medication`, which this card first assumed). Both Business Admin and Clinic Admin can read it. The page shows values as text, with no Save, since the ERP has no write.

**Scope change (2026-12-15)** — Read-only view for Admin / Support only if the ERP adds a view capability (open question 2); the Super-admin edits in the ERP's portal.

**Description** — Page 'Medication settings' (sidebar Clinic > Medication settings, route /medication-settings) showing the settings that apply to all clinics: Next dose card (on/off, default on), Dose change notice (on/off, default on), Ending soon period (days, default 7) and Show finished medicines for (3 months, 6 months, 12 months or All, default All; staff always see all). FRD: Admin / Support can view, Super-admin edits. ERP appendix: `settings.medication` is held by the Business Admin only, so a Clinic Admin cannot read the page unless the ERP grants it (Open question 5, same as ADM-106). The menu item follows the capability. The same read model is used by SHR-009 for the Ending soon period (SHR-009 AC-13 requires an inline 'Couldn't load' state, no hard-coded default).

**Scope** — In: read-only form, capability-gated sidebar item and route, loading/error, stub adapter. Out: editing (ADM-110).

**Acceptance criteria**
- AC-1 Given a holder of `settings.medication`, When they open the page, Then the four settings are shown with their saved values and the notice 'These settings apply to all clinics.'.
- AC-2 Given a Clinic Admin without the capability, Then the sidebar item is not shown, the route redirects to Today and the server refuses the read with 403.
- AC-3 Given a read-only viewer (capability to view but not edit, if the ERP provides one), Then every control is disabled and no Save button is drawn.
- AC-4 Given the settings cannot be loaded, Then 'Medication settings can't be loaded. Try again.' is shown with a retry button and no default values are displayed as if saved.
- AC-5 Given a setting value is the Ending soon period, Then it is shown as a whole number of days between 1 and 30.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_MEDSET_TITLE | Medication settings | Page title |
| ADMIN_MEDSET_ALL_CLINICS_NOTE | These settings apply to all clinics. | Helper |
| ADMIN_MEDSET_NEXT_DOSE_LABEL | Next dose card | Toggle label |
| ADMIN_MEDSET_DOSE_NOTICE_LABEL | Dose change notice | Toggle label |
| ADMIN_MEDSET_DOSE_NOTICE_HELPER | When on, the patient gets a push when a new step with a different dose starts. | Helper |
| ADMIN_MEDSET_ENDING_SOON_LABEL | Ending soon period | Number label |
| ADMIN_MEDSET_ENDING_SOON_HELPER | Days before a course ends when staff see 'Ending soon'. | Helper |
| ADMIN_MEDSET_FINISHED_FOR_LABEL | Show finished medicines for | Select label |
| ADMIN_MEDSET_FINISHED_OPTION_3M | 3 months | Option |
| ADMIN_MEDSET_FINISHED_OPTION_6M | 6 months | Option |
| ADMIN_MEDSET_FINISHED_OPTION_12M | 12 months | Option |
| ADMIN_MEDSET_FINISHED_OPTION_ALL | All | Option |
| ADMIN_MEDSET_LOAD_ERROR | Medication settings can't be loaded. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-109-01 | Component | P1 | Stub with defaults | Open page | Four settings and note shown | AC-1, AC-5 |
| TC-ADM-109-02 | Authz | P0 | Clinic Admin without settings.medication | Open route; call read | No menu item; redirect; 403 | AC-2 |
| TC-ADM-109-03 | Component | P1 | View-only context | Open page | Controls disabled; no Save | AC-3 |
| TC-ADM-109-04 | Component | P1 | Stub fails | Open page | Error and retry; no defaults shown as saved | AC-4 |
| TC-ADM-109-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

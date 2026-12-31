# ADM-020 — Assessment record page: title, tabs, source badges and entry routes

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | Comments & Activity panel needs ERP B34 (comments and activity panel); the rest is buildable |
| Depends on | FND-004, FND-013, SHR-002, SHR-004, SHR-007, SHR-011, ADM-005, ADM-027 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 5 Onboarding Assessment Record, 5.1 Layout & Common Behaviour, 9 App-Portal Naming Reference |

**ERP guide v2 (2026-12-15)** — Comments & Activity (B34) is now in the ERP (see SHR-007). The assessment endpoints changed: status `Skipped by patient`, per-section state (`sections`, `skipped`, `skipped_sections`), `round`, `next_retake_due`, `retake_in_progress`, and the new `portal.assessment.submit` ("Submit for the patient": at least 3 of sections 1-5 answered, `Idempotency-Key`) and `portal.assessment.history` ("Score over time"). A save never submits any more: the status stays Awaiting patient or Skipped by patient until `submit`.

**Description** — The page frame for the full assessment, opened from Patient details ('Open & edit all 7 steps', ADM-018), from a pending row in Patients (ADM-009), or after saving a new patient ('Fill the assessment now', ADM-013). Title '<Patient name> · Onboarding assessment' with the onboarding status badge (same as the list), replaced by 'Not Saved' after any change. Tabs: 1 About you · 2 Your health · 3 Daily habits · 4 How you're feeling · 5 Daily life · 6 Body composition · 7 Lab results · Review & score; a green dot marks a complete section (`complete` of `assessment.get`). Section header '<App section name> · <Domain name>' (for example 'About you · Body measurements & weight history') with the app's one-line description below, a source badge per section ('Entered by patient · DD MMM' blue; 'Updated by clinic · <staff name> · DD MMM' green; 'Not entered yet' grey) from `badges`, and the page-header buttons '← Patients' and 'Save' (save is ADM-026). Admin and Super-admin can view and edit all 7 sections; users with `assessment.view` or `assessment.view_result` but without `assessment.edit` see the page read-only. Open question 1: only the section-1 description is given in the FRD ('Share your measurements and weight history to help shape your custom program.'); BA must supply the other six one-line descriptions. Open question 2: the ERP `badges` cover sections 1-6 only; what does the source badge of section 7 show (assumed: 'Updated by clinic' from the lab `measured_on`/no badge until the ERP says)? Comments & Activity panel at the bottom is the shared SHR-007 panel and stays WAITING EXTERNAL for ERP B34 (hidden, no error).

**Scope** — In: route, page shell, tab bar with completion dots, section header, source badge, read-only mode, loading/error, entry points, '← Patients'. Out: The field groups of each section (ADM-021..024), Review & score (ADM-025), Save (ADM-026).

**Acceptance criteria**
- AC-1 Given a valid patient in scope, When the page opens, Then the title reads '<Patient name> · Onboarding assessment' with the status badge ('Awaiting patient (N/5)', 'Pending clinic · 6–7' or 'Onboarding complete').
- AC-2 Given the tab bar, When rendered, Then the tabs read '1 About you', '2 Your health', '3 Daily habits', '4 How you're feeling', '5 Daily life', '6 Body composition', '7 Lab results', 'Review & score' and a green dot appears on each tab whose `complete[n]` is true.
- AC-3 Given each section, When shown, Then the header reads '<App section name> · <Domain name>' and the source badge follows `badges` (blue 'Entered by patient · DD MMM', green 'Updated by clinic · <staff name> · DD MMM', grey 'Not entered yet').
- AC-4 Given any field is changed, When the user edits, Then the title badge changes to 'Not Saved'; navigating away asks to discard unsaved changes (FRD: leaving discards them) with the standard dialog.
- AC-5 Given the user lacks `assessment.edit`, When the page opens, Then all fields are read-only and the 'Save' button is not drawn.
- AC-6 Given the patient is out of scope or unknown, When the page opens, Then the same generic forbidden state appears and no patient data is shown.
- AC-7 Given the three entry routes (Patient details, pending row, after save), When used, Then each lands on this page for the right patient; '← Patients' returns to the list.
- AC-8 Given `portal.assessment.get` fails with 5xx, When the page opens, Then a generic error with retry is shown and no field is editable.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_RECORD_TITLE | {patient} · Onboarding assessment | Page title |
| ADMIN_OASIS_RECORD_NOT_SAVED_BADGE | Not Saved | Title badge |
| ADMIN_OASIS_RECORD_BACK_BUTTON | ← Patients | Header button |
| ADMIN_OASIS_RECORD_SAVE_BUTTON | Save | Header button |
| ADMIN_OASIS_SOURCE_PATIENT_BADGE | Entered by patient · {date} | Source badge blue |
| ADMIN_OASIS_SOURCE_CLINIC_BADGE | Updated by clinic · {staff} · {date} | Source badge green |
| ADMIN_OASIS_SOURCE_NONE_BADGE | Not entered yet | Source badge grey |
| ADMIN_OASIS_SECTION_HEADER | {section} · {domain} | Section header |
| ADMIN_OASIS_SECTION_COMPLETE_ARIA | {tab}, complete | Tab green dot |
| ADMIN_OASIS_RECORD_LOAD_ERROR | We could not load the assessment. | Error state |
| existing: COMMON_UNSAVED_* | from FND-013 | Discard dialog |
| existing: PATIENT_ONBOARDING_*_BADGE | from SHR-013 | Status badge |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-020-01 | API | P0 | Patient FXO-0042 in scope | Open record | Title with name and status badge | AC-1 |
| TC-ADM-020-02 | Component | P0 | complete={1:true,2:false,...} | Render tabs | 8 tabs with exact names; dot on 1 only | AC-2 |
| TC-ADM-020-03 | Component | P1 | badges for 1,2,none | Render sections | Blue/green/grey badges with dates and staff name | AC-3 |
| TC-ADM-020-04 | E2E | P1 | Edit a field | Edit; click '← Patients' | Badge 'Not Saved'; discard dialog | AC-4 |
| TC-ADM-020-05 | Authz | P0 | User with assessment.view_result only | Open record | Read-only; no Save; POST save is 403 | AC-5 |
| TC-ADM-020-06 | Authz | P0 | Admin of clinic A; patient of B | Open URL | Generic forbidden; no data | AC-6 |
| TC-ADM-020-07 | E2E | P1 | Three entry points | Use each | Correct patient each time | AC-7 |
| TC-ADM-020-08 | Component | P1 | get returns 503 | Open | Error + retry; fields not editable | AC-8 |
| TC-ADM-020-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-15)** — Built the page at `/onboarding/{id}` (owned by the Patients menu item, so Admin opens it and other roles get Forbidden): title with the status badge, eight tabs with a green dot on complete sections, section header and source badge from `badges`, a read-only mode (no Save without `assessment.edit`), loading, generic not-found and retry states, and '← Patients'. `GET /api/patients/{id}/assessment` joins `portal.assessment.questions` and `portal.assessment.get`. Until ADM-021 to ADM-024 add the editors, each section lists its answers as text and the lab values. The Save button is drawn for editors but stays disabled (saving is ADM-026), and the 'Not Saved' title and discard prompt are wired to a `dirty` flag that the editors will set (AC-4 is met when they land). Tab names and section headers come from the ERP question list (`name`, `domain`), not from our labels, so they follow the app wording (ADM-027). Open: the one-line section descriptions are still missing (open question 1), and section 7 has no badge in the ERP, so none is drawn for it (open question 2).

**Progress notes (2026-12-15)** — AC-4 is now met: any edit flips the title to 'Not Saved' and arms the discard prompt (ADM-021 editors). Save is wired (see ADM-021 notes).

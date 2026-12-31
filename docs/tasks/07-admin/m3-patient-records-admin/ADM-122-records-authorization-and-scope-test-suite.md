# ADM-122 — Records authorization and scope test suite

| Field | Value |
| ----- | ----- |
| Epic | Patient records and documents (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | ADM-111, ADM-113, ADM-114, ADM-115, SHR-012, FND-012 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 1.3 |

**Description** — Role-by-capability tests for the Records tab and its calls: `document.view` (Business Admin, Clinic Admin, Endocrinologist, Dietitian), `document.upload` (Business Admin, Clinic Admin only), `document.manage` (Business Admin, Clinic Admin), `masters.document_types` (Business Admin only). Dietitian and Endocrinologist are read-only; the Personal trainer has no `document.view` so the Records tab is absent for them (the ERP guide wins over any FRD wording). Clinic scope: Clinic Admin only linked clinics, Business Admin all.

**Scope** — In: API and E2E tests, scope matrix, button visibility vs server answer. Out: feature implementation.

**Acceptance criteria**
- AC-1 Given the roles above, When each calls records.documents, records.view, records.download and files.get_url for an in-scope patient, Then holders of `document.view` get 200 and others 403 FORBIDDEN.
- AC-2 Given files.init_upload and files.complete, Then only holders of `document.upload` succeed; Endocrinologist and Dietitian get 403 and their UI has no Upload button.
- AC-3 Given an out-of-scope or unknown patient or document id, Then every call answers the same 403 OUT_OF_SCOPE body.
- AC-4 Given the document-type dropdown source, Then a Clinic Admin without `masters.document_types` still obtains the list of active types for the upload dialog or the open question 12 outcome is applied (test documents the decision).
- AC-5 Given a Personal trainer, Then no Records tab is shown and the endpoints answer 403.

**Checklist** — [ ] Dev  [ ] Labels (none)  [ ] Authorization (the subject)  [ ] Audit  [ ] Notifications (n/a)  [ ] API adapter (n/a)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-122-01 | Authz | P0 | Seeded users | Call four read endpoints per role | 200/403 per matrix | AC-1 |
| TC-ADM-122-02 | Authz | P0 | Seeded users | Call init_upload/complete per role | Only BA, CA succeed | AC-2 |
| TC-ADM-122-03 | Authz | P0 | Two clinics | Call with foreign and unknown ids | Identical 403 bodies | AC-3 |
| TC-ADM-122-04 | E2E | P1 | Clinic Admin session | Open upload dialog | Types list loads (per Open question 12 outcome) | AC-4 |
| TC-ADM-122-05 | Authz | P1 | Trainer session | Open patient; call documents | No tab; 403 | AC-5 |
| TC-ADM-122-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-17)** — Portal side done: `records-medicines-authz.test.ts` (foreign and unknown patient answer the same, 403 passes through for list and both upload steps, no ERP text) and the Upload button test in `records-tab.test.tsx` (TC-ADM-122-02, 03). Not covered here: the role matrix against real roles, the Trainer having no Records tab, and Clinic Admin reading the type list (the upload options call needs only `document.upload`, so Open question 12 no longer applies) need a sandbox with seeded users (HRD-001).

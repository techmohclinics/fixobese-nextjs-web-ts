# ADM-102 — Open the prescription PDF from Medicines, Overview and Records

| Field | Value |
| ----- | ----- |
| Epic | Patient medicines (Admin view) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (`portal.prescriptions.pdf` documented) |
| Depends on | ADM-100, SHR-008, SHR-009, SHR-009b, FND-016, FND-015, END-020 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 1.3 (Open prescription PDF), 2.1 (Last prescription), 2.3 (Prescription link), 6.2 (audit) |

**Description** — Admin / Support and the Super-admin can open the PDF of any prescription of a patient in their scope: from the 'Last prescription' link in the summary, from each dose step and the card's 'View the prescription' in Dose history, and from the prescription lines on Overview. Opening uses `portal.prescriptions.pdf` (capability `prescription.view`), which returns a signed `url` valid for 300 s and `file_name`; the link is requested fresh on each click, never stored or logged, and opened through the shared viewer (FND-016). The PDF open is audited by the server (the endpoint is audited even though it is a GET). Do not use `files.get_url`: that needs `document.view` and some roles lack it (ERP note). Open question 3: the signed link downloads under the storage key name, so the viewer fetches it as a blob and shows `file_name`; confirm inline preview is acceptable for PDFs.

**Scope** — In: link wiring for the three places, fresh signed URL per click, expired-link retry, NOT_FOUND handling, audit expectation. Out: PDF generation (END-020), Records document viewer for uploaded files (ADM-114).

**Acceptance criteria**
- AC-1 Given a prescription with a PDF, When the user clicks 'View the prescription' on a Dose history card, Then the app calls `portal.prescriptions.pdf` for the latest step's prescription and opens the PDF in the shared viewer.
- AC-2 Given a dose step row, When its PDF link is clicked, Then the PDF of the prescription that created that step opens (not the latest one).
- AC-3 Given the summary 'Last prescription' link 'RX-2026-0101 · 23 Sep 2026 · Dr. Ritu Kapadia', When clicked, Then the same PDF opens.
- AC-4 Given the signed link has expired (older than 300 s) or the viewer gets 403/410, When the user clicks again, Then a new link is requested; the old URL is never reused, stored, logged or shown in the UI.
- AC-5 Given the server answers 404 NOT_FOUND (no PDF), Then the message 'The prescription file isn't available.' is shown and nothing opens.
- AC-6 Given a prescription outside the user's scope, When its id is called directly, Then the server answers 403 OUT_OF_SCOPE (same as unknown) and the UI shows the generic not-found state.
- AC-7 Given the open succeeds, Then the server audit log has one 'prescription PDF opened' entry for the user, role, patient and prescription (verified in API test; UI adds no audit of its own).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_RX_PDF_UNAVAILABLE_ERROR | The prescription file isn't available. | Error toast/inline on 404 |
| ADMIN_RX_PDF_OPEN_ERROR | We couldn't open the prescription. Please try again. | Error on network/503 |
| existing: PATIENT_RX_PDF_CHIP_ARIA | Open prescription {rxId} | Link aria-label |
| ADMIN_RX_PDF_VIEW_BUTTON | View the prescription | Dose history card link |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-102-01 | Component | P0 | Mock prescriptions.pdf returns url | Click View the prescription on a card | Latest step PDF opens in viewer | AC-1 |
| TC-ADM-102-02 | Component | P1 | Course with 3 steps | Click step 1 link | Step 1's prescription PDF requested | AC-2 |
| TC-ADM-102-03 | Component | P1 | Summary shows last prescription | Click the link | Same PDF opens | AC-3 |
| TC-ADM-102-04 | Unit | P0 | Fake timers | Click, wait 301 s, click again | Second click requests a new URL; no URL in storage or logs | AC-4 |
| TC-ADM-102-05 | Component | P1 | Mock 404 NOT_FOUND | Click link | Message 'The prescription file isn't available.' and nothing opens | AC-5 |
| TC-ADM-102-06 | Authz | P0 | Clinic A admin | Call pdf for clinic B prescription id | 403 OUT_OF_SCOPE; generic not-found state | AC-6 |
| TC-ADM-102-07 | API | P1 | Staging | Open a PDF then read audit log | One audit entry with user, role, patient, prescription | AC-7 |
| TC-ADM-102-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — The PDF links were already in place from SHR-008/SHR-009b (Last prescription in the summary, each dose step and the card's link in Dose history), each fetching a fresh link through `/api/prescriptions/<id>/pdf`, which streams the bytes so no storage URL reaches the browser. What this task added: a 404 or 403 from that route now shows 'The prescription file isn't available.' with no frame (before, it showed the generic load error with Try again); other failures keep the generic error and Try again, which asks for a new link. The existing viewer test for the error and retry now uses a 503.

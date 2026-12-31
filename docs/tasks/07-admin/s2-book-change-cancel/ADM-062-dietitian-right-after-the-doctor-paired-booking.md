# ADM-062 — Dietitian right after the doctor (paired booking)

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (trial selection by the doctor needs B15-B18, see Open question 17) |
| Depends on | ADM-060, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.4, 4.5, 6, 7 |

**Description** — For 'Endocrinologist & Dietitian' (and for an Endocrinologist booking when the doctor selected the dietitian trial) the booking adds a dietitian slot right after the doctor. Preview from `portal.scheduling.nutritionist_after` (capability `appointment.book`; inputs clinic, practitioner, appointment_type, mode, starts_at, `nutritionist_type`) returns `dietitian` and `starts_at` or both null; the UI shows '<time> with <dietitian> · assigned automatically' or 'No dietitian free right after — pick another time' (Continue disabled). The preview is not a promise: `scheduling.book` with `nutritionist_type` may choose differently and returns `paired`. Both appointments share clinic, date and mode and are linked as one visit; there is no fixed gap.

Linked behaviour handled by other tasks: moving the doctor moves the dietitian (ADM-064), cancelling the doctor cancels both (ADM-065). The clinic can change only the dietitian time from the details dialog per FRD 4.5, but the ERP says the dietitian half cannot be moved alone (only cancelled): Open question 17: FRD 4.5/6 'change the dietitian slot on its own' contradicts ERP `scheduling.move` ('Cannot move only the dietitian half'); ERP guide followed, so only cancel-and-rebook is offered until the ERP changes. Also the trial rule ('shown only when the doctor selected the trial') has no ERP field.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Preview call, preview text, Continue gating, `nutritionist_type` on book, paired row in the summary/booked screens. Out: Move/cancel linkage (ADM-064/065); trial flag source (ADM-079).

**Acceptance criteria**
- AC-1 Given combined service and a chosen doctor time, Then the preview is requested and shows '<time> with <dietitian> · assigned automatically'.
- AC-2 Given the preview returns no dietitian, Then 'No dietitian free right after — pick another time' is shown and Continue is disabled.
- AC-3 Given the doctor time changes, Then the preview is requested again and stale previews are ignored.
- AC-4 Given the booking succeeds, Then the response `paired` is shown as a second row in the booked dialog ('Two appointments, back to back.').
- AC-5 Given NO_NUTRITIONIST at book time, Then nothing is booked, the mapped message is shown and the user stays at Step 4.
- AC-6 Given an Endocrinologist-only booking where the doctor did not select the trial, Then no dietitian is added and no preview is requested.
- AC-7 Given the practitioner is not an endocrinologist, Then the ERP rejects `fields.nutritionist_type` and the UI never offers the option for that practitioner.
- AC-8 Given a clinic outside scope, Then the preview call returns 403 and the UI shows the not-found state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BOOK_PAIRED_TITLE | Dietitian right after | Step 4 section |
| ADMIN_BOOK_PAIRED_PREVIEW | {time} with {dietitian} · assigned automatically | Preview |
| ADMIN_BOOK_PAIRED_TRIAL_BADGE | Trial | Tag |
| ADMIN_BOOK_PAIRED_NONE | No dietitian free right after — pick another time | Preview (same as ADMIN_SCHED_ERROR_NO_NUTRITIONIST) |
| ADMIN_BOOK_PAIRED_LOADING_ARIA | Checking the dietitian | Loading |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-062-01 | E2E | P0 | Stub dietitian free | Combined, doctor 10:00 | Preview shown | AC-1 |
| TC-ADM-062-02 | Component | P0 | Stub returns null | Render | None text; Continue disabled | AC-2 |
| TC-ADM-062-03 | Component | P1 | Change time twice quickly | Observe | Last response wins | AC-3 |
| TC-ADM-062-04 | E2E | P0 | Book with pairing | Confirm | Two rows in booked dialog | AC-4 |
| TC-ADM-062-05 | API | P1 | NO_NUTRITIONIST at book | Confirm | Message, nothing booked, stays at Step 4 | AC-5 |
| TC-ADM-062-06 | Component | P1 | Endocrinologist only, trial not selected | Observe | No add-on | AC-6 |
| TC-ADM-062-07 | API | P1 | Practitioner dietitian | Call preview | 422 fields.nutritionist_type; option hidden in UI | AC-7 |
| TC-ADM-062-08 | Authz | P0 | Other clinic | Call preview | 403 | AC-8 |
| TC-ADM-062-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-18)** — Paired preview built in Step 4: `GET /api/scheduling/nutritionist-after`, asked again whenever the time or a type changes and stale answers are dropped. A null dietitian shows 'No dietitian free right after' and Continue stays disabled. A doctor-only booking never asks. NO_NUTRITIONIST at confirm returns to Step 4 with the message. Open point: the ERP has no link between a visit type and a service (open question 15), so the dietitian's visit type uses a second select when there are several types. Tests: TC-ADM-062-01 to 04.

## Update (2026-12-30)
- The dietitian preview calls `portal.scheduling.dietitian_after` with `dietitian_type` (route `/api/scheduling/dietitian-after`), reads `dietitian` or `nutritionist`; `book` sends `dietitian_type`; the practitioner and type lookups ask for the service `dietitian`. Test TC-ADM-062-05. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

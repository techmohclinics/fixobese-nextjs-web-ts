# ADM-098 — End-to-end journey suite: call-back to counselling, booking, change and outcome

| Field | Value |
| ----- | ----- |
| Epic | S8 Scheduling and activity quality suites |
| Portal | Admin / Support |
| Type | Task |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none; steps involving packages or free slots run when B15-B18 / B36 exist |
| Depends on | ADM-066, ADM-068, ADM-069, ADM-070, ADM-063, ADM-064, ADM-065, ADM-056, ADM-072 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 1, 2, 3, 4, 5, 6, 7, 8 |

**Description** — Scripted journey against a test ERP site (or the stub): the app creates a call-back request; the front desk logs a call ('Reached — booking the session'); books the counselling session; after the session books 'Endocrinologist & Dietitian'; adds the meeting link for the online visit; changes the time; cancels one; marks another Completed and one Didn't Attend; the Past tab banner count goes down; the history lists every step. The suite runs headless in CI with seeded data and also as a manual UAT checklist.

**Scope** — In: Seed data, scripted steps, assertions on lists/status/history, cleanup, UAT checklist. Out: Unit tests of the individual tasks.

**Acceptance criteria**
- AC-1 Given a new App call-back request, Then it appears with status New and the 'N new' counter increases.
- AC-2 Given 'Log call' with 'Reached — booking the session', Then the status becomes Called and the counselling dialog opens; after booking the status is 'Session booked'.
- AC-3 Given the session is marked Completed, Then the patient appears in 'After the counselling session' and 'Book appointments' opens Step 2 with the combined service.
- AC-4 Given the combined booking, Then two linked appointments exist (back to back) and an online one shows 'Link pending' until ADM-072 saves a link, then 'Google Meet · link sent'.
- AC-5 Given 'Change date or time', Then status Moved and the dietitian slot moves; given 'Cancel appointment', Then both rows are Cancelled.
- AC-6 Given a past booked visit, Then the banner count includes it, and after 'Completed' or 'Didn't Attend' the count drops.
- AC-7 Given the whole journey, Then the details history of each appointment lists booking, move, cancel and outcome with actor and time and no raw ERP text appears in any message.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

None introduced.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-098-01 | E2E | P1 | Seeded site | Create request | Row New; counter | AC-1 |
| TC-ADM-098-02 | E2E | P1 | Request | Log call Reached; book session | Called then Session booked | AC-2 |
| TC-ADM-098-03 | E2E | P1 | Completed session | After-counselling card | Book appointments opens Step 2 | AC-3 |
| TC-ADM-098-04 | E2E | P1 | Combined booking online | Book; add link | Two appointments; link states | AC-4 |
| TC-ADM-098-05 | E2E | P1 | Booked pair | Move; cancel | Moved; Cancelled both | AC-5 |
| TC-ADM-098-06 | E2E | P1 | Past visits | Record outcomes | Banner count drops | AC-6 |
| TC-ADM-098-07 | Manual/UAT | P2 | Whole journey | Review histories and messages | Complete; no raw ERP text | AC-7 |
| TC-ADM-098-LBL | Unit | P2 | Task introduces no labels | Check that no user-visible string literal is added | Label check passes trivially (no labels introduced) | none (N/A, no labels) |

**Progress notes (2026-12-18)** — Built as `src/lib/scheduling-journey.test.ts` (TC-ADM-098-01 to 07): the real portal routes walked in order against a small stateful stand-in for the ERP (call-backs and visits are kept between steps; nothing reaches the real ERP; a browser run needs a second server and a seeded ERP site, as the onboarding journey ADM-017 also notes). Proved: a new call-back is New and the counter goes up; Reached — booking the session makes it Called with the call on its history; after the counselling session the patient is in 'After the counselling session' with nothing booked; the online doctor-and-dietitian booking makes two linked visits, the link shows null (pending) until one is saved, then Google Meet, and the card shows booked; changing the time moves the dietitian too (Moved) and cancelling one cancels both; the Past banner count drops with Completed and Didn't Attend; each visit's history lists booking, move, cancel or outcome with who and when; and no message carries the ERP's text. Skipped, with the reason: booking the counselling session itself (ADM-069 waits for the ERP's counsellor list; the session is seeded as completed). Still open: the same journey against a seeded ERP test site and the manual UAT checklist (TC-ADM-098-07 manual part). Status stays IN PROGRESS until then.

# ADM-072 — Online visit links screen: needed list and save link

| Field | Value |
| ----- | ----- |
| Epic | S4 Online visit links, practitioner schedules and booking rules |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (screen layout from the earlier agreed design is not in the FRD: Open question 26) |
| Depends on | ADM-050, ADM-051 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 8, 4.7, 5.2 |

**Description** — `/online-visit-links`. The meeting is created in Google Meet or Zoom outside FIXOBESE; the front desk pastes the link, saves, and the patient receives an e-mail with the link and a push with 'Join the call' in the app (server side). Online appointments without a link show 'Link pending' and stay listed as 'Needed'. Moving an online visit keeps the link and re-sends it; cancelling removes it (ERP). Built from the appointments list (`mode` online, from `attend`) and `portal.scheduling.set_meeting_link` (capability `appointment.book`; `link` string or null to remove; only https `meet.google.com` or `zoom.us`, max 500 characters; Zoom must be a join link `/j/...`; ERP returns `provider` and `changed`, never the link).

Open question 26: the FRD says this screen is 'already agreed and not changed' but its layout is not in the FRD; this task proposes two tabs, Needed (online, upcoming, no link) and Added (online with link). Open question 27: the ERP returns many English messages for `fields.link` without codes; until codes exist the UI validates the URL pattern locally and maps any server rejection to one generic label (never the raw text). Open question 28: link removal tells nobody (ERP); should the UI warn the staff that the patient is not told? The same save flow is reachable from the appointment details dialog and the booked screen ('Add meeting link').

**Scope** — In: Page, tabs, rows, link form (dialog or inline), local validation, save and remove, deep link from details/booked screens. Out: Patient e-mail/push (server).

**Acceptance criteria**
- AC-1 Given the page opens, Then the tab 'Needed' lists upcoming and today's online appointments without a link (ordered soonest first) and 'Added' lists those with a link (provider shown, URL never listed).
- AC-2 Given 'Add meeting link', Then a field accepts a Google Meet or Zoom join link; any other host, a non-https link, an over-500-character link or a Zoom link not of the form /j/... shows an inline error and Save is disabled.
- AC-3 Given Save, Then `set_meeting_link` is called with an Idempotency-Key and the row moves from Needed to Added with 'Google Meet · link sent' (or Zoom) after the server confirmed.
- AC-4 Given the link is unchanged (`changed` false), Then the UI shows 'No changes to save' and sends nothing further.
- AC-5 Given 'Remove link' on an added row, Then after confirmation `link` null is sent and the row returns to Needed.
- AC-6 Given a cancelled or finished visit (VISIT_NOT_OPEN), or an in-person visit (NOT_ONLINE), Then the mapped message is shown and the row refreshes.
- AC-7 Given the ERP rejects `fields.link`, Then a generic label is shown under the field, never the raw ERP text.
- AC-8 Given a user without `appointment.book`, Then the menu item is hidden and writes are refused with 403; an out-of-scope appointment gives the not-found state.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_VISITLINKS_TITLE | Online visit links | Page title (existing nav: SHELL_NAV_ONLINE_VISIT_LINKS) |
| ADMIN_VISITLINKS_TAB_NEEDED | Needed | Tab |
| ADMIN_VISITLINKS_TAB_ADDED | Added | Tab |
| ADMIN_VISITLINKS_COLUMN_PATIENT | Patient | Column |
| ADMIN_VISITLINKS_COLUMN_PRACTITIONER | Practitioner | Column |
| ADMIN_VISITLINKS_COLUMN_DATE_TIME | Date & Time | Column |
| ADMIN_VISITLINKS_COLUMN_LINK | Link | Column |
| ADMIN_VISITLINKS_ADD_BUTTON | Add meeting link | Row action |
| ADMIN_VISITLINKS_UPDATE_BUTTON | Update link | Row action |
| ADMIN_VISITLINKS_REMOVE_BUTTON | Remove link | Row action |
| ADMIN_VISITLINKS_LINK_LABEL | Meeting link | Field |
| ADMIN_VISITLINKS_LINK_PLACEHOLDER | Paste the Google Meet or Zoom link | Placeholder |
| ADMIN_VISITLINKS_LINK_HELPER | Create the call in Google Meet or Zoom outside FIXOBESE. The patient gets the link by email. | Helper |
| ADMIN_VISITLINKS_LINK_ERROR | Enter a valid Google Meet or Zoom link (https). | Validation |
| ADMIN_VISITLINKS_SAVED_TOAST | Meeting link saved | Toast after server OK |
| ADMIN_VISITLINKS_NO_CHANGES | No changes to save | Info |
| ADMIN_VISITLINKS_REMOVED_TOAST | Meeting link removed | Toast |
| ADMIN_VISITLINKS_NEEDED_EMPTY | Every online visit has a link | Empty (Needed) |
| ADMIN_VISITLINKS_ADDED_EMPTY | No links added yet | Empty (Added) |
| existing: ADMIN_APPOINTMENTS_LINK_PENDING_CHIP | (ADM-052) | Needed rows |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-072-01 | E2E | P0 | 2 online visits, one with link | Open page | Needed 1, Added 1 | AC-1 |
| TC-ADM-072-02 | Component | P0 | Type http link, other host, 501 chars, Zoom /s/ | Type each | Inline error; Save disabled | AC-2 |
| TC-ADM-072-03 | E2E | P0 | Valid Meet link | Save | Row moves to Added after server OK | AC-3 |
| TC-ADM-072-04 | API | P1 | Same link again | Save | 'No changes to save' | AC-4 |
| TC-ADM-072-05 | E2E | P1 | Added row | Remove link | Returns to Needed | AC-5 |
| TC-ADM-072-06 | API | P1 | Cancelled visit; in-person visit | Save | Mapped messages | AC-6 |
| TC-ADM-072-07 | API | P2 | Stub 422 fields.link | Save | Generic label | AC-7 |
| TC-ADM-072-08 | Authz | P0 | No appointment.book; other clinic visit | Replay | 403/not-found | AC-8 |
| TC-ADM-072-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — `/online-visit-links` (menu item with `appointment.view`; Add, Update and Remove need `appointment.book`). Tabs Needed and Added with counts, columns Patient, Practitioner, Date & Time, Link (provider, never the URL), soonest first. The ERP has no online filter on `appointments`, so `GET /api/appointments/online-links` reads the `today` and `upcoming` tabs (up to 5 pages of 100 each, a notice shows if there were more), keeps open (Booked or Moved) online visits and splits them by link. The dialog checks the pasted link locally (https, meet.google.com or zoom.us, Zoom `/j/<digits>`, at most 500 characters, no spaces) and keeps Save disabled until it passes; `POST /api/appointments/<id>/meeting-link` sends it with an Idempotency-Key, and a rejected link shows the one generic label (the ERP's sentence is never passed on). `changed: false` shows 'No changes to save'; removal asks first and says the patient is not told (open question 28 answered in the text); NOT_ONLINE and VISIT_NOT_OPEN show their messages and the list reloads. The same dialog is offered from the appointment details dialog for online visits that have not started. Not tried against the real ERP (it e-mails patients).

**Progress notes (2026-12-16, guide v3)** — The Needed tab now comes from the ERP's own `portal.scheduling.links_needed` (online, open, no link, today and the next 30 days, soonest first; the visit leaves when it gets a link, is cancelled or is over). Added is still built from the appointments list (no online filter exists). The route reads up to 5 x 100 for each and still says when it was cut. Test TC-ADM-072-10 updated.

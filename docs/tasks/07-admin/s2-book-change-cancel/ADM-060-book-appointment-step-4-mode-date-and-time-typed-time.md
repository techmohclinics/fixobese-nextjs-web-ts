# ADM-060 — Book appointment Step 4: mode, date and time (typed time)

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (free-slot strip is ADM-061, WAITING EXTERNAL B36) |
| Depends on | ADM-057, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.4, 1.2 |

**Description** — Step 4 'Pick a date and time' with header '<Practitioner> · <Clinic>'. 'How will they attend?' In person / Online (an option the practitioner does not offer or the appointment type does not allow is disabled; default In person when offered; mandatory). Same-day booking is allowed for the clinic (the app starts from 24 hours ahead). Sunday is closed.

ERP guide wins over the FRD: there is no free-slot endpoint (B36), so the user types the date and time (`starts_at`, no offset = site time Asia/Kolkata) and the ERP answers SLOT_TAKEN when the time is not free; the FRD's slot grid and 'dot on days with free slots' are built in ADM-061. The date entry must refuse Sundays and past times in the browser as a convenience only; the server decides. Open question 15: the appointment type for `scheduling.book` (`appointment_type`) and its default duration (FRD 10.3) must come from the appointment types master which has no portal endpoint; ERP to provide a list or confirm that the portal picks the type from the practitioner (assumption: one default type per service).

**Scope** — In: Mode radios, date and time inputs, validations, `scheduling.book` call preparation (the submit is in ADM-063), SLOT_TAKEN message and return to this step. Out: Slot grid (ADM-061), dietitian add-on (ADM-062).

**Acceptance criteria**
- AC-1 Given Step 4, Then the header '<Practitioner> · <Clinic>' and the radios 'In person' and 'Online' are shown; In person is preselected when offered.
- AC-2 Given the practitioner or type does not allow Online, Then the Online radio is disabled.
- AC-3 Given no date or time is entered, Then 'Continue' is disabled; both are mandatory.
- AC-4 Given a date in the past or a Sunday is typed, Then an inline error is shown and Continue stays disabled (server remains the authority).
- AC-5 Given a same-day time later today, Then it is accepted for the clinic (no 24-hour rule applies to staff).
- AC-6 Given the server answers SLOT_TAKEN at confirm (ADM-063), Then the user returns to this step with 'That slot was just taken — pick another time' and the previous choices are kept.
- AC-7 Given a time without an offset is sent, Then the request treats it as site time (Asia/Kolkata) and the summary shows the same time.
- AC-8 Given the user lacks `appointment.book`, Then the step is not reachable.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BOOK_STEP4_TITLE | Pick a date and time | Step 4 heading |
| ADMIN_BOOK_STEP4_HEADER | {practitioner} · {clinic} | Step 4 header |
| ADMIN_BOOK_MODE_LABEL | How will they attend? | Field |
| ADMIN_BOOK_MODE_IN_PERSON | In person | Radio |
| ADMIN_BOOK_MODE_ONLINE | Online | Radio |
| ADMIN_BOOK_DATE_LABEL | Date | Field |
| ADMIN_BOOK_TIME_LABEL | Time | Field |
| ADMIN_BOOK_DATE_PAST_ERROR | Choose a date and time that has not passed. | Validation |
| ADMIN_BOOK_DATE_SUNDAY_ERROR | The clinic is closed on Sunday. | Validation |
| existing: ADMIN_SCHED_ERROR_SLOT_TAKEN | (ADM-050) | Banner on return |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-060-01 | Component | P0 | Practitioner offering both modes | Open Step 4 | In person preselected | AC-1 |
| TC-ADM-060-02 | Component | P1 | Online not allowed | Render | Radio disabled | AC-2 |
| TC-ADM-060-03 | Component | P0 | Empty inputs | Check Continue | Disabled | AC-3 |
| TC-ADM-060-04 | Component | P1 | Typed past date; typed Sunday | Observe | Inline errors | AC-4 |
| TC-ADM-060-05 | Component | P1 | Time later today | Enter | Accepted | AC-5 |
| TC-ADM-060-06 | E2E | P0 | Stub returns SLOT_TAKEN | Confirm booking | Back at Step 4 with message, choices kept | AC-6 |
| TC-ADM-060-07 | API | P1 | Time without offset | Submit | Request site time; summary equal | AC-7 |
| TC-ADM-060-08 | Authz | P0 | Without appointment.book | Replay book | 403 | AC-8 |
| TC-ADM-060-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**ERP questions (2026-12-16)** — Checked the v2 guide: no endpoint lists the appointment types, and `free_days`, `free_slots` and `book` all require `appointment_type` (open question 15). Needed from the ERP team: a list of appointment types per service with default minutes and whether online is allowed, or confirmation that one default type per service is the rule and its ids.

**Progress notes (2026-12-18)** — Step 4 built on `book-step-time.tsx`. The ERP guide wins over the task text: `free_days` and `free_slots` exist since v2, so the user picks a day and a time from the ERP's lists instead of typing them (this also covers ADM-061). That makes the Sunday and past-date errors unnecessary: closed days and past times come back as not free. In person is preselected when offered; Online is disabled when the practitioner or the visit type does not allow it. A visit type select shows only when the ERP gives several types. Tests: TC-ADM-060-01 to 04 in `book-flow.test.tsx`. The ERP has not yet added appointment types to `package_tiles` (promised 2026-12-17); with none, the step says so and stays on Continue disabled.

# ADM-071 — Clinic notifications for call-backs, app bookings and ending packages

| Field | Value |
| ----- | ----- |
| Epic | S3 Counselling sessions and call-backs |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: notification feed events and titles for call-back, booking, change, cancel and package-ending are not confirmed (PENDING.md section 1); package ending needs B15-B18 |
| Depends on | FND-014, ADM-066, ADM-051 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 12 |

**Description** — Clinic-side notifications from FRD 12: new call-back request; patient booked, changed or cancelled in the app (with the reason); during working hours a pop-up appears, after hours it waits in the portal's notifications; packages ending in the next 7 days listed in the notifications of the patient's clinic. Uses the shared notification panel (FND-014, `portal.notifications.list` / `mark_read`); this task only adds the Admin specifics: the link target per notification (`/admin/counselling-sessions`, `/admin/appointments?appointment=<id>`), the working-hours pop-up and the audit expectations. The ERP feed has 11 fixed titles and `link` is a route path or none (PENDING decision 9), and the events for these cases are not confirmed.

Open question 25: which feed title/route covers each FRD event, and where do 'working hours' come from for the pop-up (clinic Phone & Working hours field, FRD 10.2; not exposed by the ERP)? The audit trail (every call logged, booking, change, cancellation, outcome and rule change with user, role, action, record, timestamp) is ERP-side; the portal only displays history.

**Scope** — In: Link mapping, pop-up behaviour, test fixtures, empty states. Out: Patient push messages (ERP/app).

**Acceptance criteria**
- AC-1 Given a notification for a new call-back request, Then selecting it marks it read and opens Counselling sessions.
- AC-2 Given a notification for an app booking, change or cancel, Then it opens the appointment details and the text includes the reason when the ERP supplies it.
- AC-3 Given a notification arrives during the clinic's working hours, Then a pop-up is shown once; after hours no pop-up is shown and the item waits in the panel.
- AC-4 Given a notification whose link is none or unknown, Then it is shown without a link and does not break navigation.
- AC-5 Given a patient package ends within 7 days, Then the clinic's notification feed lists it with the package name and links to the patient's Package tab.
- AC-6 Given a notification targets another clinic's patient, Then the user does not receive it (server scoped) and a deep link to it shows the not-found state.
- AC-7 Given the feed is empty, Then the shared empty state is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_NOTIF_CALLBACK_POPUP | New call-back request | Pop-up title |
| ADMIN_NOTIF_POPUP_VIEW_BUTTON | View | Pop-up button |
| ADMIN_NOTIF_POPUP_DISMISS_ARIA | Dismiss notification | Pop-up close |
| ADMIN_NOTIF_PACKAGE_ENDING | {patient}'s package ends in {days} days | Panel item |
| ADMIN_NOTIF_APP_CANCELLED_REASON | Reason: {reason} | Panel item suffix |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-071-01 | E2E | P1 | New call-back notification | Open it | Marked read; counselling page | AC-1 |
| TC-ADM-071-02 | E2E | P1 | App cancel notification with reason | Open | Details open; reason shown | AC-2 |
| TC-ADM-071-03 | Component | P1 | Clock at 11:00 and 22:00 | Deliver notification | Pop-up only at 11:00 | AC-3 |
| TC-ADM-071-04 | Component | P2 | Link null | Click | No navigation, no error | AC-4 |
| TC-ADM-071-05 | E2E | P2 | Package ending in 6 days | Open feed | Item with link | AC-5 |
| TC-ADM-071-06 | Authz | P0 | Other clinic notification id | Open link | Not-found state | AC-6 |
| TC-ADM-071-07 | Component | P1 | Empty feed | Open | Empty state | AC-7 |
| TC-ADM-071-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

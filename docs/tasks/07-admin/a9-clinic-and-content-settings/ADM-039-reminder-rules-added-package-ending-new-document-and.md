# ADM-039 — Reminder rules added (Package ending, New document) and patient notification categories

| Field | Value |
| ----- | ----- |
| Epic | A9 Clinic details, reminders and patient content |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); package-ending reminder also needs packages (B15-B18); decision OD-9 (owner of scheduled patient pushes) |
| Depends on | ADM-005, FND-013, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 5.1 Other Reminder Rules, 5.2 Patient Notification Categories |

**Description** — Two additions to the existing Clinic > Reminders & content screen (its Appointment reminders, Clinic-side booking alerts and Other reminder rules are described in the Appointment Booking FRD, see ADM-071 and the s-epics of the other FRD). (1) Two 'Other reminder rules': Package Ending, sent 7 days before the package end date: 'Your package ends in 7 days — <package> · <length>' (tapping opens My clinic and package); New Document, sent when the clinic adds a report or prescription: 'New report added — <name> · uploaded by the clinic' (tapping opens Records). (2) A 'Patient notification categories' card listing the app categories and the default for new patients, On / Off per category, default On for all, changing affects only patients who sign up afterwards: App notifications (Push notifications master switch; Offers and clinic updates), Appointments (Visit reminders; Booking updates), Food and activity (Meal log reminders; Diet plan updates), Records (New documents), Clinic (Messages from the clinic), Medication (Medication reminders), Exercises (Exercise reminders). Sending rules to document: when Push notifications is off no push is sent for any category and items still appear under the bell; when a category is off its pushes are not sent but items still appear under the bell; Booking updates and request updates are always shown under the bell even when off. Server behaviour, not UI. Open question: can the 7-day lead time and the message text be edited (the FRD fixes them), and who may edit categories (FRD: Admin and Super-admin yes).

**Scope** — In: two rule rows (view/enable/disable), categories card with default toggles, save, rule-text display. Out: Sending the pushes (server).

**Acceptance criteria**
- AC-1 Given the Other reminder rules list, When rendered, Then 'Package Ending' and 'New Document' appear with their message texts and trigger descriptions, each with an on/off switch.
- AC-2 Given the categories card, When rendered, Then the ten categories are listed under their five groups with an 'On for new patients' switch each, default On.
- AC-3 Given a switch is changed and Save is pressed, When the server confirms, Then the new default is shown and a note states 'Applies to patients who sign up afterwards; existing patients keep their choices.'; nothing is shown as saved before the answer.
- AC-4 Given the sending rules, When displayed in the help text, Then they state that off categories still appear under the bell and that Booking updates are always shown.
- AC-5 Given a user without the capability to edit settings, When the screen renders, Then switches are read-only and the server refuses writes with 403.
- AC-6 Given the audit rule, When defaults change, Then the change is recorded server-side ('Changes to ... notification category defaults').

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_REMINDERS_PACKAGE_ENDING_TITLE | Package Ending | Rule title |
| ADMIN_REMINDERS_PACKAGE_ENDING_TEXT | Your package ends in 7 days — {package} · {length} | Rule message |
| ADMIN_REMINDERS_NEW_DOCUMENT_TITLE | New Document | Rule title |
| ADMIN_REMINDERS_NEW_DOCUMENT_TEXT | New report added — {name} · uploaded by the clinic | Rule message |
| ADMIN_NOTIF_CATEGORIES_TITLE | Patient notification categories | Card title |
| ADMIN_NOTIF_CATEGORY_PUSH | Push notifications | Category |
| ADMIN_NOTIF_CATEGORY_OFFERS | Offers and clinic updates | Category |
| ADMIN_NOTIF_CATEGORY_VISIT_REMINDERS | Visit reminders | Category |
| ADMIN_NOTIF_CATEGORY_BOOKING_UPDATES | Booking updates | Category |
| ADMIN_NOTIF_CATEGORY_MEAL_LOG | Meal log reminders | Category |
| ADMIN_NOTIF_CATEGORY_DIET_PLAN | Diet plan updates | Category |
| ADMIN_NOTIF_CATEGORY_NEW_DOCUMENTS | New documents | Category |
| ADMIN_NOTIF_CATEGORY_CLINIC_MESSAGES | Messages from the clinic | Category |
| ADMIN_NOTIF_CATEGORY_MEDICATION | Medication reminders | Category |
| ADMIN_NOTIF_CATEGORY_EXERCISE | Exercise reminders | Category |
| ADMIN_NOTIF_GROUP_APP | App notifications | Group heading |
| ADMIN_NOTIF_GROUP_APPOINTMENTS | Appointments | Group heading |
| ADMIN_NOTIF_GROUP_FOOD_ACTIVITY | Food and activity | Group heading |
| ADMIN_NOTIF_GROUP_RECORDS | Records | Group heading |
| ADMIN_NOTIF_GROUP_CLINIC | Clinic | Group heading |
| ADMIN_NOTIF_GROUP_MEDICATION | Medication | Group heading |
| ADMIN_NOTIF_GROUP_EXERCISES | Exercises | Group heading |
| ADMIN_NOTIF_ON_FOR_NEW_LABEL | On for new patients | Column |
| ADMIN_NOTIF_APPLIES_NOTE | Applies to patients who sign up afterwards; existing patients keep their choices. | Note |
| ADMIN_NOTIF_SENDING_RULES | When Push notifications is off, no push is sent for any category; every item still appears under the bell. When a category is off, its pushes are not sent; the item still appears under the bell. Booking updates and request updates are always shown under the bell, even when switched off. | Help text |
| ADMIN_NOTIF_SAVED_TOAST | Notification defaults saved. | Toast |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-039-01 | Component | P2 | Rules list | Render | Both rules with exact text | AC-1 |
| TC-ADM-039-02 | Component | P2 | Categories mock | Render | 10 categories in 5-6 groups, default On | AC-2 |
| TC-ADM-039-03 | API | P1 | Delayed success | Toggle; Save | Note shown; saved only after response | AC-3 |
| TC-ADM-039-04 | Component | P3 | Help text | Render | Three sending rules shown | AC-4 |
| TC-ADM-039-05 | Authz | P0 | Read-only user; POST | Toggle; call BFF | Read-only; 403 | AC-5 |
| TC-ADM-039-06 | API | P1 | ERP contract test | Change a default | Audit entry | AC-6 |
| TC-ADM-039-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

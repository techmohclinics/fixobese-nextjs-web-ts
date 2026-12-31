# Questions for the ERP team (2026-12-17)

> **Answered 2026-12-17** by the ERP team: see `ERP-ANSWERS-2026-12-17.md` (Ready, Gap and Dhruv labels per item).

Written after building against `web-portal-api-guide-v3.md`. Each question says what we need, which task it blocks or limits, and what the portal does meanwhile. Items 1 to 4 block whole features; the rest are gaps that make a screen weaker than its spec.

## A. Blocks a feature

### 1. Booking wizard lists (ADM-059, 060, 061, 062, 063, 069)
- A list of the **practitioners** a clinic offers for a service: id, name, years of experience, whether they see patients, whether they are bookable in the app, and whether they offer in person, online or both.
- A list of **appointment types** with default minutes and whether online is allowed (`scheduling.book` needs `appointment_type`; `free_days` and `free_slots` need `practitioner` and `appointment_type`).
- The counsellor's practitioner list, for the counselling booking.
- "Next free" date per practitioner (B36).
- Meanwhile: the wizard stops at step 3. The task's fallback (read practitioners from `day_view` columns and assume one appointment type per service) is **not** built; it needs a decision from us first.

### 2. Patient requests (ADM-035, 036, 037; the Requests card of ADM-034)
- `profile_settings.requests` is always null. Is there a date for the data-rights, grievance, erasure and deletion request endpoints (list, open, act)?
- Meanwhile: the Requests card on the Profile tab is not drawn.

### 3. Editing a published workout plan (B22: ADM-085, 086) and activity data (B23, B25, B27: ADM-081, 083, 087, 091)
- Edit, extend or end a published plan with a reason; copy a day or week.
- Marking exercises done and the exercise logs; 7-day and 30-day progress, ring, week grid; the Activity tab in one call.
- Meanwhile: the Activity tab shows the trainer line and the read-only plan views only.

### 4. Session dates and trainer availability (B30)
- `mark_session_request_booked` is documented as an interim button. When does the Session dates screen land, and will adding a date mark the request booked by itself?
- Meanwhile: the queue has "Mark session booked"; ADM-089's "Book session" hand-off to Session dates is not built.

## B. Data the screens need but the ERP does not send

### 5. Names instead of IDs
- `session_requests` returns `clinic` as an ID ("T1"). Please add the clinic name. Today the queue's Clinic column shows the ID.

### 6. Past plans (ADM-084)
- `workout_plans` has no completion percentage. Can the summary carry one (B25)?
- Can it also carry the "Ending soon" state, or may staff without `settings.activity_view` read `ending_soon_days`? Today we can show Not started, Running, Finished and Ended early, but not Ending soon.

### 7. Body parts (ADM-094)
- `body_parts` gives `used_by_active` as yes or no. The spec wants "Used by {count} active exercises". Can you add the count?

### 8. Research consent (ADM-034)
- `notifications.research_consent` is always null ("nothing records it yet"). When will it be recorded? Until then the card says "Not recorded yet".

### 9. Plan status on session requests (ADM-088)
- `plan_status` is always "No plan" until B25. Confirm that is the plan, and that the values "Active", "Ending soon" and "Finished" will follow.

### 10. Online links, Added tab (ADM-072)
- `links_needed` covers the Needed tab. For Added there is no online filter on `appointments`, so we read up to 5 × 100 visits per tab and filter in the portal. Can you add an `online` filter or a `links_added` list?

### 11. Referrals (END-027)
- The task text lists Psychologist and says saving unlocks calendars in the patient app. The guide says Psychologist is refused and nothing unlocks (P18). Confirm both are intended.
- `cards` has no search or filter and includes inactive patients. Can it take a name search and an active-only filter? With many patients the doctor has to page through all of them.

### 12. Uploading a document from the portal (ADM-114, ADM-115)
- The browser sends the file straight to the signed link from `files.init_upload`. Is CORS on the S3 bucket set to allow a PUT from the portal's address (the guide says it is not verified from code)? Can we have a test patient and bucket to try one real upload?
- Same for `files.get_url` downloads: confirm the bucket allows the portal's address.

## C. Screens with no endpoint at all
- Clinic details, Reminder rules, Messages to patients, Resources & videos (ADM-038 to 041).
- Medication settings (ADM-109).
- Master data for `masters.practitioners` and `booking.rules` (ADM-073, 074).
- Medicine slots are edited only in Desk: confirm there will be no portal write (ADM-107, 108 stay cancelled).
- Lab values have no endpoint of their own; they go through `portal.assessment.save` (`labs`). Confirm that is final.

## D. Smaller points
- `SLOT_TAKEN`: will `details.reason` be filled, so we can say whether the slot was booked or blocked?
- Session requests (ADM-088 AC-4): is there a row in the notification feed for a new request, so the staff alert can open the queue?
- B37: moving only the dietitian half of a paired visit. Until then only cancel and rebook is offered.
- `series_label` stays null by decision 0102; we show `uses`. Confirm.
- The masters saves (`save_exercise`, `save_body_part`, `save_workout_focus`, `save_activity_settings`) take no `Idempotency-Key`. A retry after a lost answer gets the duplicate-name error. Is that the intended pattern for all masters?

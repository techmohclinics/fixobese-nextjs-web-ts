# Open questions for the ERP team (2026-12-23)

From the web team. This is the 22 Dec list with everything the ERP guide v5 and the 23 Dec answers already settled removed, so every item below still needs an answer. Question numbers are unchanged from `ERP-QUESTIONS-2026-12-22.md` so replies can refer back to them. Questions 28, 29, 32 to 34 and 47 are product decisions for Dhruv.

Most useful first: 2 (capability codes, a wrong code hides pages from real users), 6 and 7 (prescription PDF and notification events), 15 (bucket CORS and a test patient), 20 and 21 (package and stop rules).

## A. Endocrinologist portal (from the FRD check)

2. **Menu and page gating by capability.** Please give the exact capability code for each Endocrinologist page: My Patients, Prescribe, Wellbeing flags, Referrals, Consultations, and the Medications, Dosage forms, Prescription dosage, Prescription duration and Lab tests masters. Our codes are guesses from the guide's defaults, and a wrong code would hide pages from real users.
6. **Prescription PDF.** Who generates it (ERP print format or portal)? Please confirm the layout, the RX number reset rule (per year or per clinic) and the gap policy.
7. **Push messages for prescription events (END-021) and the Endocrinologist notification feed (END-028).** Which events are emitted, with what titles and links? Can you write the audit entry for an issued prescription?

## B. Items already proposed by the ERP team (please give dates or status)

9. `clinic_name` on `session_requests`, and `city` on `portal.me.get` and `portal.patient.clinics`.
11. `used_by_active_count` on body parts.
15. Bucket CORS for the portal's addresses on staging, plus a test patient. Tell us the dev and staging addresses and we will send them.
16. Session dates and trainer availability (case E2/E3).

## C. Contract questions still open

17. **`activity_adherence` card.** We assumed `{percent, days}`. Please confirm the exact shape.
18. **Issued prescriptions keep their original snapshot (OD-new-6).** Please confirm that editing a dosage or duration master never changes issued prescriptions.
19. **Dosage master.** Is a duplicate time inside one dosage rejected? What is the strength format and maximum length?
20. **Package assignment (END-012).** What is the allowed start-date range? What is the end-date rule when the duration is in months? Does assigning replace the current package or add to it?
21. **Stop lines (OD-new-14).** May Dosage and Duration be left out when the change is Stop? Does "Other" need free text? Can a stop take effect on the same day the current step began (OD-new-19)?
22. **Scheduled steps (OD-new-17).** What happens when a future step already exists and a new step overlaps it?
23. **Flag mood values (OD-new-21).** Is it Good/Bad or Okay/Very bad?
25. **Clinic timezone (OD-6).** Please confirm the clinic timezone for "today" and relative times. We use Asia/Kolkata for now.
26. **Records, "open the stored file" (OD-new-SHR-4).** May a patient-uploaded image or PDF be opened in the viewer, using `files.get_url`?
27. **Free booking slots (B36).** When is the free-slots list planned? Until then, staff type the time.

## D. Product decisions for Dhruv

28. Should the Gym Trainer get `comment.view` for their own patients?
29. Should clinic admins also get the `session_request.new` alert when the patient already has a trainer?
32. Lab values: is the assessment form the final place to record them?
33. Comments on a patient: may the author delete their own comment?
34. Does the "Current" badge (Dietitian FRD) sit alongside the Ongoing/Finished/Stopped tags (Endocrinologist FRD) (OD-new-SHR-10)?

## F. Sign-in, 2-step verification, forgot password and invite

47. **Email domain.** Which email domain should the sign-in placeholder use now that the brand is MOH Clinics? It is `name@example.com` for now.

## G. Added 2026-12-24 (diet plan builder)

49. **Meal slots for a patient with no plan.** `diet_plans.plan` lists the meal slots only inside a draft or published plan, so for a patient with neither we read the slots from `food_log.day`, which leaves out a slot hidden from Today when it has no food. Can `plan` return the current meal slots (key, name, default time, share) even when there is no plan, or can a read endpoint for the meal slots master be added?

## H. Added 2026-12-24 (Personal trainer Today)

50. **Session today and rest days on the trainer's Today.** `trainer_today` lists only patients with trainer exercises planned today and leaves out rest days and session-only patients; the FRD (2.2) also lists a patient with a session booked today (with the time) and shows a rest-day patient with that session as "Rest day". Will the ERP add `session_today` (with the time) and include those rows, once trainer sessions (E2) exist?
51. **Trainer alert details and history.** (a) `trainer_alerts` gives `ending_soon` only as a sentence ("…plan ends in 3 days"). Can it return the plan name, end date and days left as fields, so the portal can word it as the FRD does ("plan 'X' ends on 12 Jan")? (b) The dismissals are kept for the patient's history but there is no endpoint to read them. Can one be added (patient, alert kind, dismissed at, dismissed by), for the "Alert history" on the patient page?

## I. Added 2026-12-24 (trainer marking)

52. **Undo of a marking that replaced the patient's.** The FRD (and our TRN-025 AC-2) says that when the trainer undoes a marking that replaced the patient's entry, the patient's entry comes back as the active marking. `undo_marking` leaves the exercise unmarked and keeps the patient's values only in the history (decision 0112 open point 1). Which is intended? We built what the ERP does.
53. **Double save and the patient's notice.** (a) `mark_exercise` and `undo_marking` take no Idempotency-Key: a retry after a lost answer saves again ("changed"). The portal blocks a second tap while saving, but cannot cover a timeout and retry. Can they take the key? (b) The FRD says the patient app shows "Marked by trainer" with a notice; the guide says no notification is sent. Is the notice only the tag on the day (and no push)?
54. **Marking window in the answer.** The marking screen can only say "This day can't be marked" for a date outside the window, because the back-dated days setting is not in the `exercise_day` answer. Can `exercise_day` return `window_days` (or the oldest markable date), so the screen can say "Days more than 2 days ago can no longer be marked."?


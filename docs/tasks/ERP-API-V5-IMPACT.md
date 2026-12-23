# ERP API guide v5 (2026-12-22): what it changes for the web portal

Source: `D:\fixobese\ERP API Docs\web-portal-api-guide-v5.md` (common-dev `c474f9c`, "web gaps" W1 to W15, decision 0126). Diffed against v4. 272 changed lines. Status (2026-12-23): W1 to W4, W7, W9, W12, W13, W14, W15 and the W6 link routes are built; W5, W10 and W11 need nothing from us. The table lists the work and which pending questions each answers.

## New or changed, and our work

| ERP item | What changed | Our work | Answers question (ERP-QUESTIONS-2026-12-22) |
|---|---|---|---|
| W1 | New `portal.scheduling.practitioners` (clinic, service, appointment_type, mode, patient; returns `id`, `name`, `service`, `sees`, `next_free`) and `portal.scheduling.appointment_types` (`id`, `name`, `minutes`, `online_allowed`, `service`, `who_can_book`). `book` now refuses a type that isn't the practitioner's service (422). | Booking wizard steps 2 to 4 (ADM-059 to 063, 069): replace the day_view fallback with these two lists. **Built (booking wizard uses both lists).** | 8 |
| W2 | `uses` and `trial` on `portal.scheduling.consultations` rows. | Endocrinologist Consultations: show `uses` ("2 of 3 endocrinologist visits") as the context line (END item 14). **Built.** | 1 |
| W3 | `link` filter (`added` / `needed`) on `portal.scheduling.appointments`. | Online links: Added and Needed tabs can filter on the server. **Built (Added tab uses `link=added`).** | 10 |
| W4 | `flag.entries` (`{reason, days}`) on `portal.patient.patients` rows. | My Patients Flag column: use `entries` instead of our own count from `since`. **Built.** | 3 |
| W12 | `sort` (`updated`, `name`, `next_visit`) on `portal.patient.patients`. | My Patients: send the sort; default "Last updated". **Built.** | 4 |
| W5 | Comments & Activity shows "Issued prescription {rx_number}: {medicines}". | None, display only. **Nothing to build (the ERP sends the text).** | |
| W6 | Notices carry a `link`: visits `/appointments/<id>`, flags/lab values/referrals `/patients/<patient>`, prescriptions and stopped medicines `/patients/<patient>?tab=medicines`. "Provisional: tell us your route names." | Our routes match. Confirm the notification panel opens these. Tell the ERP team our routes are as listed. **Built: `/patients/<id>` and `/patients/<id>?tab=medicines` open from the bell. Our route names are as listed; tell the ERP team.** | 7 (links) |
| W7 | `current` and `next` (`StepDose`: step, start, until, dosage, dosage_label, strength_label, dosage_form, weekly, weekly_day, when_to_take, duration) on `portal.medicines.card` rows. | Prescribe "Current:" line: use `current`; preset the weekly day and frequency; show `next` as "Changes on <start>". **Built.** | 5 |
| W9 | `details.reason` on `SLOT_TAKEN`: `booked`, `blocked`, `closed`, `past`, `mode`, `unknown`. | Booking dialogs: a specific message per reason. **Built.** | 12 |
| W10 | 33 endpoints now typed in OpenAPI, answers unchanged. | Optional: tighten our parsers from the OpenAPI files. **Optional, not started.** | 13 |
| W11 | Refused capabilities and out-of-scope clinics are audited (once per user and endpoint every 10 minutes). | None. **Nothing to build.** | 14 |
| W13 | `portal.medication_settings.medication_settings` (read only, capability `medication_settings.view`, Business Admin and Clinic Admin). | Medication settings page (ADM-109): `next_dose_card`, `dose_change_notice`, `ending_soon_days`, `show_finished_for`. **Built (read-only page, ADM-109).** | 31 |
| W14 | `search` and `active_only` on `portal.referrals.cards`. | Referrals list: name search and active-only filter. **Built.** | 24 |
| W15 | `notifications.research_consent`: true given, false withdrawn, null never given. | Profile card: show Given / Withdrawn / Not recorded. **Built (card already showed Given / Withdrawn / Not recorded).** | 30 |

## Other changes in v5

- `CONFLICT` 409 "That already exists." for a duplicate value; our masters saves already show it.
- A too-long `Idempotency-Key` is 422 (was 400).
- `WORKOUT_PLAN_NOT_RUNNING` (409) when ending or extending a plan whose end date has passed (or not started): End and Extend plan now say so (also `WORKOUT_PLAN_ENDED`).
- `week_of` after 9998-12-24 is refused (trainer availability, progress).
- `package_tiles` rows have `reason_code` (always null in the portal).
- Practitioner notices (booked, moved, cancelled, link added) now also reach the bell when the practitioner's Marley `user_id` is empty.
- Capability appendix: 79 codes (was 78); new `medication_settings.view`.
- New Vadodara (`VDR`) demo clinic: `endocrinologist.vadodara@demo.fixobese.internal`, two dietitians.
- The Endocrinologist holds `package.nutritionist_trial` (only role), `assessment.view`, `comment.add`, `package.assign`, `consultation.mark_attended`, `medicine_slots.view`.

## Still open (not answered by v5)

Capability code per Endocrinologist page (question 2), PDF generation and push messages (6, 7), the contract questions in section C and section F (reset-link inspect, role check before the code step, audit of sign-in failures, delivery channel), and the product decisions in section D (except those W13 to W15 settle).

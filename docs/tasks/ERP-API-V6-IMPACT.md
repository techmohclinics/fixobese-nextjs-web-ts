# ERP API guide v6: what it means for the web portal (2026-12-30)

Source: `ERP API Docs/web-portal-api-guide-v6.md` (changes since v5, from its change list). Checked against the code on 2026-12-30. Not checked against the live ERP.

## Done

| ERP change | What the portal does now |
|---|---|
| "Nutritionist" is "Dietitian" (decision 0137, step 1) | Requests use the new names: `portal.scheduling.dietitian_after` with `dietitian_type` (our route is now `/api/scheduling/dietitian-after`), `book`'s `dietitian_type`, `portal.patient_packages.set_dietitian_trial`, the service `dietitian` in practitioners, appointment types, the appointments filter and package rows. Answers are read under both names (`with_dietitian` or `with_nutritionist`, `dietitian_trial` or `nutritionist_trial`, the preview's `dietitian` or `nutritionist`) and the old service key `nutritionist` is turned into `dietitian` when read (`src/lib/service-key.ts`), so step 2 needs no change on our side except what is listed below. A saved link with `service=nutritionist` still works. |
| Package completion (decision 0135) | The card reads `status` Not started / Active / Completed (and the old Running / Ended), `completed_at`, `completed_by_name`. A completed package shows "Marked completed on DD MMM by <name>"; an Active one whose end date has passed shows "Date passed" (the end date no longer completes it). Booking tiles show "The package is completed — assign a new package first" for the new reason, and `book`'s `PACKAGE_COMPLETED` (409) has its own message. The trial switch's reason "The package is completed." maps to our "The package has ended." text. The Assign dialog's note now says the new package completes the running one. |
| No psychologist (decision 0131) | Removed from the booking service list (it was never offered). |
| Items 49, 51, 72, 53, 54, 58 (guide 28 and 29 Dec) | Built earlier (see ERP-ANSWERS-2026-12-28-WEB-NOTES.md). |
| Call-back requests after a cancelled session | No portal change: the call-back list simply shows what the ERP returns. |

## Still on the old names (the ERP's step 2, not announced yet)

The portal keeps reading: the service key `nutritionist` in answers (turned into `dietitian`), the pair `endocrinologist_nutritionist` (our internal name for the combined tile), the error code `NO_NUTRITIONIST`, and the capability `package.nutritionist_trial`. When the ERP announces step 2, check these four.
The ERP asked to be told when the portal uses the new names so it can schedule step 2: **not sent** (waiting for the go-ahead).

## Not built (new features, need a pick)

| ERP change | What it needs |
|---|---|
| Mark package completed / Undo completion (`mark_package_completed`, `undo_package_completion`, `actions.can_complete`, `can_undo`, capability `package.complete`: Admin and Support, Super-admin; not the Endocrinologist) | Two buttons with a confirm on the Admin's package card, each with an Idempotency-Key and `expected_modified`. |
| "Trigger re-take" (`portal.assessment.request_retake`, capability `assessment.request_retake`: Business Admin, Clinic Admin, Endocrinologist, Counsellor; `retake_requested` on the assessment and `retake_requested_at` on the overview) | A button on the Overview's assessment card and a "requested by ... on ..." line. |
| Diet gaps (`portal.diet_tracking.gaps`, `gaps_review`) | A Counsellor screen: list of patients without a dietitian consult and a 30-day panel. |
| Records: a third category, Bills | Bills in upload, list filter, move, tiles and the default document types; today the portal knows Prescriptions and Reports only. |
| `portal.medicines.summary`: `next_dose.groups` | Optional: show the next dose by slot as the day view does. |

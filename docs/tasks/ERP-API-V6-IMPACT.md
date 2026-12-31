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

## Built later the same day (2026-12-30, after the owner's pick)

| ERP change | What the portal does now |
|---|---|
| Mark package completed / Undo completion | Two buttons on the Admin's package card, shown by `actions.can_complete` / `can_undo` (the ERP gives them to Admin and Support, not the Endocrinologist). Each asks first, sends the card's `modified` and a new Idempotency-Key per tap, and shows the result only after the ERP answers; a stale card says so and reloads. Routes `/api/patients/[id]/package/complete` and `.../undo-completion`. |
| Trigger re-take | A button on the assessment card once the assessment is submitted, shown by `assessment.request_retake`; route `/api/patients/[id]/assessment/retake` (Idempotency-Key). Afterwards "Re-take requested by <name> · date"; from the overview only the date is known ("Re-take requested · date"). |
| Diet gaps | New screen `/diet-gaps` (menu item now needs `diet_gaps.view`): the Dietitian's Diet tracking screen reused with a fixed 30 days, no period switch and no "Adjust plan" link. Routes `/api/diet-gaps/summary` and `/api/diet-gaps/review`. |
| Records: Bills | Third category in the list filter, tiles (`bills`, 0 until sent), upload and move. Document types per category come from the ERP. |
| `next_dose.groups` | The Medicines summary lists the next dose's slot with each strength under the ERP's text. |

All checked with unit, route and component tests only; not in a browser or against the real ERP.

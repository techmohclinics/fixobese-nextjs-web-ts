# What the ERP team's answers of 2026-12-28 mean for the portal

Source: `2026-12-28-answers-for-web.md` (the ERP team's file, unchanged). This is our reading of it: what is settled, what we changed, and what the ERP asked us to choose. Nothing here has been sent to the ERP team.

## Settled, and what it changes for us

| # | Answer | Portal effect |
| --- | --- | --- |
| 7, 63 | ERP sends every notification; staff read `portal.notifications.list` / `mark_read`; an item has no event name | Nothing to build for sending. The bell already reads that list. The catalogue is the ERP's (see the answer's table) |
| 9, 11 | `city` on `me.get` clinics, `used_by_active_count` on body parts are Ready | Profile card can show the city (DIE-001 AC-4) |
| 52 | Undo leaves the exercise unmarked; the patient's marking is only in history | What TRN-025 already does; card deviation stays |
| 54 | No `window_days`; the date outside the window is refused with `fields.date` | As built |
| 57, 59 | Exercise name 60; images JPG, JPEG, PNG, GIF, WebP up to 10 MB, 1 to 10 | As built |
| 61 | 10 periods a day is the ERP's; touching periods allowed; unlink is refused while periods exist; a clinic-side endpoint exists (`save_trainer_availability`) | As built; clinic-side entry is a possible later task |
| 64 | Inactivity alerts are live: kind `inactive` on `trainer_alerts` | **Fixed today:** the portal rejected the whole alerts list on an unknown kind. `inactive` now shows ("{patient} has marked no exercise on the last planned days"), and an unknown kind is skipped, not an error (TC-TRN-005-23) |
| 66, 67 | Patients list pages on the server (20/100/500/2500, filter, sort, `total`); other lists vary; masters return everything | HRD-004: the ERP side is confirmed for patients; `consultations` has no filter or sort; `diet_plans.plans` max 50 |
| 68, 69 | Deactivation ends sessions at once; lock is per email and a password reset clears it; the 30-minute idle end is the ERP's (`SESSION_IDLE` on refresh) | The portal already shows the timeout message for `SESSION_IDLE` |
| 70 | Scope ended mid-session is `OUT_OF_SCOPE` (403) on reads and writes | As built (we show "This patient is no longer assigned to you.") |
| 73 | Diet template name check ignores case and tidies spaces; delete never refuses "in use" | As built |
| 55 | A dev server can have demo data and `dev.sign_in_code` (a known sign-in code, only with developer mode); no settable clock; no reset command; no diet data in the demo seed; a hosted test site is Dhruv's | The journey suites (TRN-032 and the others) could run against such a dev server for sign-in, scope and trainer flows, but not for diet or clock-dependent steps |

## The ERP asked us to choose (answers still to give)

| # | The choice | Our suggestion |
| --- | --- | --- |
| 49 | Meal slots for a patient with no plan: as its own call, or on `plan` | Its own call (it is a site-wide list, not part of a plan) |
| 51 | Add `days_left` and `end_date` fields to `ending_soon`; and a dismissal history endpoint | Yes to the fields (we word the alert from them); no history for now |
| 53 | Idempotency-Key on `mark_exercise`; `undo_marking` already safe | Yes for `mark_exercise` (a retry now adds a change to history) |
| 54 | Add `window_days` to `exercise_day` | Yes, small, lets the screen say how many days back |
| 58 | Idempotency-Key on `add_exercise` | Yes |
| 60 | Paging for `exercises` | Not needed now; the library is small |
| 72 | Clinic hours, or an `open_now` flag, on `me.get` | `open_now` (the card only needs "clinic open / closed") |
| 15 | The portal's dev and staging addresses for the bucket's CORS | Needs you: the real addresses |

## Decisions that are not ours alone

- **56: may a trainer edit or deactivate their own exercise?** **Decided 2026-12-29: yes.** Needs the ERP to add an author check and an "is mine" flag; then the library screen gets Edit and Deactivate. Not built until the ERP confirms.
- **65: a "push failed" warning on the trainer's screen.** **Decided 2026-12-29: dropped.** Nothing to build.
- **16, 62: session dates (E2).** The ERP says "Add session date" should open the session request until the screens exist. Today it opens the "isn't available yet" page. Where exactly should it go (the patient's page, or a request screen)? Not changed yet. **Decided 2026-12-29: keep the "isn't available yet" page as it is. No change.**
- **71: the ERP audits every refused call; keeping a second copy in the portal is a duplicate.** The portal writes its own record of each refusal (ADM-049, HRD-001 AC-7, and the tests TC-HRD-001-09, TC-DIE-029-07, TC-TRN-031-10 I added). **Decided 2026-12-29: remove ours and rely on the ERP's. Done** (denied.ts, its call and TC-ADM-049-01, TC-HRD-001-09, TC-DIE-029-07, TC-TRN-031-10 removed).

## ERP reply on the picks, 2026-12-29 (49, 51, 53, 54, 58, 60, 72, 15)

Built on the ERP (common-dev commit 3df31af, MR !252); not confirmed against the live ERP from here.

- **49** `portal.diet_plans.meal_slots`, no input, `food_log.view`: done on the web (DIE-020).
- **51** `days_left` and `end_date` on `ending_soon`: done (TRN-005). No dismissal history.
- **72** `open_now` on each clinic in `me.get`: done (FND-006).
- **53, 58** Idempotency-Key on `mark_exercise`, `undo_marking`, `add_exercise`: the web did not send it; now sends a new key for each tap or Save (TRN-024, 025, 013).
- **54** `window_days`, `can_mark`, 422 on `fields.date`: `can_mark` and the 422 were handled already; `window_days` not read (not needed yet).
- **60** no paging: nothing to do.
- **15** bucket CORS: the ERP still waits for the portal's dev and staging web addresses (not sent; we need them).


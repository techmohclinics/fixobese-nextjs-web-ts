# ADM-031 — Package card and package end-date change

| Field | Value |
| ----- | ----- |
| Epic | A7 Patient details: Profile & settings tab |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B15-B18 and C25 (packages, assigning a package, visits left): nothing to call yet |
| Depends on | ADM-029, SHR-011 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 2.2 Package |

**Description** — Package card of the Profile & settings tab, same as the patient's 'My clinic and package': Package (name and length in months, e.g. '3-month Metabolic · 3 months'), usage rows 'Endocrinologist visits', 'Nutritionist visits', 'Nutritionist trial', 'Gym trainer sessions', 'Gym trainer trial', each 'N of M used' (a row whose total is 0 is hidden), Clinic Phone (the reception number from Clinic details, ADM-038), start date, end date and 'Ends in N days'. Admin / Super-admin can change the end date here (capability `package.change_end_date`; the rule and endpoint are in the Appointment Booking FRD 9.3, see ADM-078, other FRD, which owns package assign / end-date change on the patient Package tab; this card must reuse that adapter and not duplicate it). Label rule: the FRD usage rows say 'Nutritionist' and 'Gym trainer'; the UI says Dietitian and Personal trainer ('Dietitian visits', 'Dietitian trial', 'Personal trainer sessions', 'Personal trainer trial'). Open question: validation of the new end date (before start? in the past?) is not in this FRD.

**Scope** — In: card, usage rows, clinic phone, end-date change dialog and call. Out: Package builder and assignment (Appointment Booking FRD).

**Acceptance criteria**
- AC-1 Given a patient with a package, When the card renders, Then it shows the package name and length, usage rows 'N of M used' for services with a total above 0, the start and end dates and 'Ends in N days'.
- AC-2 Given a service with total 0, When rendered, Then its row is hidden.
- AC-3 Given the usage row names, When rendered, Then they read Dietitian visits, Dietitian trial, Personal trainer sessions and Personal trainer trial (never 'Nutritionist' or 'Gym trainer').
- AC-4 Given a user with `package.change_end_date`, When the end date is changed and confirmed, Then the new date shows only after the server confirms and 'Ends in N days' recalculates.
- AC-5 Given the user lacks `package.change_end_date`, When the card renders, Then no change control is drawn and the server refuses a direct call with 403.
- AC-6 Given the patient has no package, When rendered, Then the card shows 'No package assigned.'
- AC-7 Given the clinic phone is empty, When rendered, Then the row is hidden.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PROFILE_PACKAGE_TITLE | Package | Card title |
| ADMIN_PROFILE_PACKAGE_NAME_LABEL | {name} · {months} months | Package line |
| ADMIN_PROFILE_PACKAGE_USAGE_ENDO | Endocrinologist visits | Usage row |
| ADMIN_PROFILE_PACKAGE_USAGE_DIETITIAN | Dietitian visits | Usage row |
| ADMIN_PROFILE_PACKAGE_USAGE_DIETITIAN_TRIAL | Dietitian trial | Usage row |
| ADMIN_PROFILE_PACKAGE_USAGE_TRAINER | Personal trainer sessions | Usage row |
| ADMIN_PROFILE_PACKAGE_USAGE_TRAINER_TRIAL | Personal trainer trial | Usage row |
| ADMIN_PROFILE_PACKAGE_USED_LABEL | {used} of {total} used | Usage value |
| ADMIN_PROFILE_PACKAGE_ENDS_IN_LABEL | Ends in {days} days | Badge |
| ADMIN_PROFILE_PACKAGE_CLINIC_PHONE_LABEL | Clinic Phone | Row label |
| ADMIN_PROFILE_PACKAGE_CHANGE_END_BUTTON | Change end date | Button |
| ADMIN_PROFILE_PACKAGE_EMPTY | No package assigned. | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-031-01 | API | P1 | Package with totals | Render | Rows and dates as specified | AC-1 |
| TC-ADM-031-02 | Component | P2 | Trainer trial total 0 | Render | Row hidden | AC-2 |
| TC-ADM-031-03 | Component | P1 | Label scan | Render | Dietitian / Personal trainer wording | AC-3 |
| TC-ADM-031-04 | API | P0 | Mock change success after delay | Change date | Shown after response; days recalculated | AC-4 |
| TC-ADM-031-05 | Authz | P0 | No package.change_end_date | Render; POST | No control; 403 | AC-5 |
| TC-ADM-031-06 | Component | P2 | No package | Render | 'No package assigned.' | AC-6 |
| TC-ADM-031-07 | Component | P3 | Empty phone | Render | Row hidden | AC-7 |
| TC-ADM-031-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: patient_packages (B16 to B18). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Built on guide v3 (`portal.patient_packages.patient_package` and `change_package_end_date`): `PackageCard` on the Profile & settings tab (and on Overview for roles without that tab). Usage rows read Doctor, Dietitian and Personal trainer (never the ERP's labels); a row with nothing included is hidden; chips Ends in N days / Ends today / Ended on / Starts on; the change-end-date dialog sends the card's `modified` as the guard and shows the new date only after the ERP answered (a stale card is 409: the latest is shown). Buttons follow the ERP's `actions`, no role checks. **Not built:** Clinic Phone (the ERP's `profile_settings.clinic_phone` comes with ADM-034 / ADM-038). Label deviation: the endocrinologist row says "Doctor visits" because a test (TC-FND-003-08) bans "Endocrinologist" in labels. Tests TC-ADM-031-01 to -13.

## Update (2026-12-30)
- Guide v6: the card reads status Not started / Active / Completed (and the old Running / Ended) with `completed_at` and `completed_by_name`; Completed shows "Marked completed on DD MMM by <name>", an Active package past its end date shows "Date passed". The trial switch is `dietitian_trial` (the old `nutritionist_trial` is read as a fallback) and posts to `set_dietitian_trial`. Tests TC-ADM-031-12, 40. Mark completed / Undo completion are not built (see ERP-API-V6-IMPACT.md). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

## Update (2026-12-30, completion)
- Mark package completed and Undo completion buttons (guide v6, decision 0135) on the package card, shown by `can_complete` / `can_undo`; confirm first, Idempotency-Key per tap, `expected_modified` guard, result shown after the ERP answers. Tests TC-ADM-031-41, 50, 51, 52. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

# ADM-058 — Book appointment Step 2: what would you like to book

| Field | Value |
| ----- | ----- |
| Epic | S2 Book, change and cancel |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B15 to B18 (packages and visits left); trial flag in `scheduling` rows |
| Depends on | ADM-057, ADM-079 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 4.2, 9.2, 9.4, 9.5 |

**Description** — Service tiles as in the app's 'What's in your package': Endocrinologist ('<left> of <total> visits left'), Dietitian ('1 trial session' if the doctor selected the trial and it is unused, otherwise visits left; the clinic may book the dietitian alone), Personal trainer ('1 trial session' or '<left> of <total> sessions left'; choosing it shows a note and the button 'Open Personal trainers' instead of Continue), Endocrinologist & Dietitian ('Same visit. The first free dietitian slot right after the doctor.'). A service with 0 left is disabled with 'No visits left — update the package first'.

Waiting on ERP: the visits-left counts and the package come from packages (B15-B18), which are not built; `uses`, `trial` and `series_label` are always null. Until then the tiles can only be shown without counts and nothing is disabled, which contradicts the FRD, so the task stays WAITING EXTERNAL. Open question 12: should booking be allowed without a package (no counts, no disabling)? Open question 13: the FRD tile button says Open Gym coaches; the UI names the role Personal trainer and the menu item already exists as SHELL_NAV_GYM_COACHES, so the button text is 'Open Personal trainers' unless BA wants the menu wording (see ADM-090). `scheduling.book` has no service for personal trainer booking.

UI wording: the FRD (copied from the app) says Nutritionist and Gym trainer; the project decision (00-README) is that staff screens say Dietitian and Personal trainer, so all label values below use those names. ERP codes (`nutritionist_type`, `NO_NUTRITIONIST`, service key `nutritionist`) are unchanged.

**Scope** — In: Four tiles, counts, disabled state, personal trainer redirect, preselecting 'Endocrinologist & Dietitian' when coming from the after-counselling card. Out: Package maintenance (ADM-076 to ADM-078).

**Acceptance criteria**
- AC-1 Given the patient has a package, Then each tile shows '<left> of <total> visits left' (Endocrinologist, Dietitian) or '<left> of <total> sessions left' (Personal trainer) using the server's counts.
- AC-2 Given the dietitian trial is selected by the doctor and unused, Then the Dietitian tile shows '1 trial session'.
- AC-3 Given a service has 0 left, Then its tile is disabled with 'No visits left — update the package first'.
- AC-4 Given 'Endocrinologist & Dietitian' is chosen, Then the tile text 'Same visit. The first free dietitian slot right after the doctor.' is shown and the flow continues to Step 3.
- AC-5 Given 'Personal trainer' is chosen, Then a note and the button 'Open Personal trainers' replace Continue and the button opens the Personal trainers screen (ADM-090).
- AC-6 Given the user came from the after-counselling card, Then 'Endocrinologist & Dietitian' is preselected.
- AC-7 Given the package ended (end date passed), Then all tiles are disabled with the reason and no booking call can be made from this dialog.
- AC-8 Given the user lacks `appointment.book`, Then the step is not reachable.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_BOOK_STEP2_TITLE | What would you like to book? | Step 2 heading |
| ADMIN_BOOK_TILE_ENDOCRINOLOGIST | Endocrinologist | Tile |
| ADMIN_BOOK_TILE_NUTRITIONIST | Dietitian | Tile |
| ADMIN_BOOK_TILE_TRAINER | Personal trainer | Tile (service name) |
| ADMIN_BOOK_TILE_COMBINED | Endocrinologist & Dietitian | Tile |
| ADMIN_BOOK_TILE_VISITS_LEFT | {left} of {total} visits left | Tile |
| ADMIN_BOOK_TILE_SESSIONS_LEFT | {left} of {total} sessions left | Tile |
| ADMIN_BOOK_TILE_TRIAL | 1 trial session | Tile |
| ADMIN_BOOK_TILE_NO_VISITS | No visits left — update the package first | Disabled tile |
| ADMIN_BOOK_TILE_COMBINED_HELPER | Same visit. The first free dietitian slot right after the doctor. | Tile |
| ADMIN_BOOK_TRAINER_NOTE | Personal trainer sessions are planned by the trainer. Open Personal trainers to book. | Personal trainer note |
| ADMIN_BOOK_OPEN_GYM_COACHES_BUTTON | Open Personal trainers | Replaces Continue |
| ADMIN_BOOK_PACKAGE_ENDED_HELPER | The package has ended | Disabled tiles |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-058-01 | E2E | P1 | Patient with package fixture | Open Step 2 | Counts shown per tile | AC-1 |
| TC-ADM-058-02 | Component | P1 | Trial selected and unused | Render | '1 trial session' | AC-2 |
| TC-ADM-058-03 | Component | P0 | Service with 0 left | Try to select | Disabled with text | AC-3 |
| TC-ADM-058-04 | E2E | P1 | Choose combined | Continue | Step 3, helper text | AC-4 |
| TC-ADM-058-05 | E2E | P1 | Choose Personal trainer | Observe | Note + Open Personal trainers replaces Continue | AC-5 |
| TC-ADM-058-06 | E2E | P2 | Start from after-counselling | Open | Combined preselected | AC-6 |
| TC-ADM-058-07 | Component | P1 | Ended package | Render | All disabled | AC-7 |
| TC-ADM-058-08 | Authz | P0 | User without appointment.book | Open | Not reachable; 403 | AC-8 |
| TC-ADM-058-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `scheduling.package_tiles` (B18). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Step 2 (`BookStepService`) on `portal.scheduling.package_tiles` (route `/api/appointments/package-tiles`): four tiles with the server's counts, our own wording (visits / sessions / 1 trial session / N of M trial sessions left), disabled tiles with the reason (ended, not in this package, no visits left), combined tile helper, Personal trainer note with "Open Personal trainers" (links to `/personal-trainers`, the existing menu route) replacing Continue, combined tile preselected from the after-counselling card, header shows the package name, no package gives every tile with no counts. Tile names say "Doctor" and "Doctor & Dietitian" (TC-FND-003-08 bans "Endocrinologist" in labels). Step 3 is not built (ADM-059 waits for the practitioner list): Continue on Step 2 moves to an empty Step 3. The `mobile` lookup for other-clinic patients is not offered here. Tests TC-ADM-058-01 to -11.

## Update (2026-12-30)
- Guide v6: tiles read `with_dietitian` (fallback `with_nutritionist`); the service key `nutritionist` is read as `dietitian`; a completed package is its own reason and `PACKAGE_COMPLETED` (409) has its own message. Test TC-ADM-058-12. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

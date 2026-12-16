# END-008 — My Patients wiring for Endocrinologist

| Field | Value |
| ----- | ----- |
| Epic | E2 Patient details endocrinologist actions |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | SHR-001 (patient list), END-001, END-029 (scope endpoint) |
| FRD reference | Endocrinologist.txt 3, 3.1, 3.2, 2.4; DEVELOPMENT_PLAN 5.B.1 |

**Description** — Compose the shared patient list component (SHR-001) as the Endocrinologist home screen: clinic scope, no '+ Add patient', Endocrinologist subtitle, footer 'N of M · <clinic>', row click to Patient Details. Columns, chips, badges, empty state and score-band colours are owned by SHR-001 (existing PATIENT_* keys); this task owns the composition and the role-specific text.

**Scope** — In: scope parameter (assigned clinics), action composition (hide admin-only), subtitle with counts, home route, row navigation, scope tests. Out: the list internals (SHR-001), care-team auto-fill (backend; Admin FRD 7.3).

**Acceptance criteria**
- AC-1 Given a signed-in Endocrinologist assigned to 'Clinic A · Surat', When My Patients opens, Then only patients of assigned clinics are listed (all of them, without per-patient assignment) and the page is the post-login home.
- AC-2 Given the page, Then the subtitle reads 'Patients assigned to you · Clinic A · Surat. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. 3 patients still pending.' with N = patients in scope whose onboarding is not complete; N = 1 shows '1 patient still pending', N = 0 shows '0 patients still pending'.
- AC-3 Given two assigned clinics, Then the subtitle clinic text lists both separated by ' / ' (proposed; OD-new-3b) and the footer shows 'N of M · <clinic>'.
- AC-4 Given the Endocrinologist, Then the '+ Add patient' button is not rendered and a replayed create-patient request returns 403.
- AC-5 Given filter chips All (default), Onboarding pending, Onboarding complete, Active, Inactive, Flagged, Then only one is active at a time (behaviour owned by SHR-001) and Flagged shows patients with an open wellbeing flag (state from END-026).
- AC-6 Given a row click, Then Patient Details opens on the Overview tab for that patient (END-009).
- AC-7 Given a patient from another clinic is requested by id, Then the response is the same not-found state as for an unknown id (no existence disclosure).
- AC-8 Given no match, Then the shared empty state 'No patients match these filters.' appears (existing).
- AC-9 Given the clinic assignment of the user changes while the page is open, When the next request runs, Then the server scope is re-evaluated and the list refreshes without cross-clinic rows.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server clinic scope)  [ ] Audit (n/a, read)  [ ] Notifications (n/a)  [ ] API adapter (SHR-011 adapter with clinic scope)  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_PATIENTS_TITLE | My Patients | Page title |
| ENDO_PATIENTS_SUBTITLE | Patients assigned to you · {clinic}. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. {pending} still pending. | Subtitle |
| ENDO_PATIENTS_PENDING_COUNT_ONE | 1 patient | {pending} when 1 |
| ENDO_PATIENTS_PENDING_COUNT_OTHER | {count} patients | {pending} otherwise |
| ENDO_PATIENTS_FOOTER | {shown} of {total} · {clinic} | Footer |
| ENDO_PATIENTS_CLINIC_SEPARATOR | {first} / {second} | Joins several clinics (proposed) |
| existing | PATIENT_LIST_* columns, chips, badges, empty state, score bands (SHR-001) | List |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-008-01 | E2E | P0 | Dr Mehta (Clinic A); 10 patients in A, 4 in B | Sign in | Home lists exactly the 10 Clinic A patients | AC-1 |
| TC-END-008-02 | Component | P1 | 3 incomplete onboardings | Read subtitle | Exact FRD sentence ending '3 patients still pending.' | AC-2 |
| TC-END-008-03 | Unit | P1 | Pending counts 0, 1, 2 | Render | '0 patients', '1 patient', '2 patients' | AC-2 |
| TC-END-008-04 | Component | P2 | Clinics A and B | Render | Both clinics in subtitle; footer 'N of M · …' | AC-3 |
| TC-END-008-05 | Authz | P0 | Endocrinologist | POST create patient directly | 403; no button in DOM | AC-4 |
| TC-END-008-06 | Component | P1 | Chips | Select Flagged then Active | Only one active; Flagged shows open-flag patients | AC-5 |
| TC-END-008-07 | E2E | P1 | List | Click row 'FXO-0012' | Opens details Overview | AC-6 |
| TC-END-008-08 | Authz | P0 | Clinic B patient id | GET /patients/FXO-0099 and a non-existent id | Identical not-found responses | AC-7 |
| TC-END-008-09 | Component | P2 | Filter returning none | Apply | 'No patients match these filters.' | AC-8 |
| TC-END-008-10 | API | P1 | User moved from A to B mid-session | Refresh list | Only B patients | AC-9 |
| TC-END-008-LBL | Component | P1 | Labels | Label check | Pass | all |

**Progress notes (2026-12-16)** — The composition already existed from SHR-001 (the shared `/patients` page with the Endocrinologist's text, scope from the server, no Add patient button without `patient.create`, footer 'N of M · clinics', row click to Patient details). This pass checked it against the FRD and fixed one thing: several clinics are now joined with ' / ' (they were joined with a comma). Added tests for the exact subtitle sentence, the 0 / 1 / 2 pending counts, the clinic text and footer, and the missing Add patient button. The 'ENDO_PATIENTS_*' keys of the task table were not added: the existing `PATIENT_LIST_*` keys give the same sentences, and two sets would only drift apart. The replayed create-patient 403 (AC-4) and the scope re-check (AC-9) are the ERP's; the permission suite END-030 covers the portal's side. Not seen in a browser.

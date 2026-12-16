# END-027 — Referrals

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-11 (referral destinations, calendar unlock, patient push contract), OD-1 |
| Depends on | END-001, END-029, SHR-004 (OASIS data) |
| FRD reference | Endocrinologist.txt 8, 8.1; DEVELOPMENT_PLAN 5.B.6 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Referrals are not built (ERP C24). Nothing to call yet. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Clinical -> Referrals: after reviewing the patient and the OASIS score, the endocrinologist advises who else the patient needs. One card per patient with score, band, onboarding status, the three highest OASIS domains and the Refer to checkboxes. Saving unlocks the ticked consultants' calendars in the patient app.

**Scope** — In: card list, domains calculation, checkboxes, save, activity, clearing referrals. Out: patient app calendar behaviour, push delivery.

**Acceptance criteria**
- AC-1 Given the screen, Then the subtitle reads 'Counsellor → endocrinologist → dietitian / personal trainer. After reviewing the patient and their OASIS score, advise who else they need — it unlocks those calendars in the patient app.' (FRD says 'gym coach'; decided role name used).
- AC-2 Given a patient card, Then it shows patient name, score %, risk band and onboarding status (badge as in the patient list); patients whose steps 1–5 are incomplete show '—' for score and 'Awaiting patient (N/5)' (list scope and eligibility: OD-new-25, proposal: all in-scope patients, searchable, 20 per page).
- AC-3 Given the highest domains, Then the three highest-scoring OASIS domains are shown with percentages of each domain's maximum, for example 'Body & weight history 73% · Comorbidities 64% · Body composition 60%'; domains 6 and 7 are included only when at least one value has been entered; ties are broken by domain order 1..7; fewer than three scored domains show only those available.
- AC-4 Given 'Refer to', Then checkboxes Dietitian, Personal trainer, Psychologist are pre-ticked with the patient's current referrals; the field is optional.
- AC-5 Given 'Save Referral' with some boxes ticked, When the server confirms, Then the referrals are saved, the ticked consultants' calendars unlock in the patient app (backend), the activity log records 'Referred Anita Shah to Dietitian, Personal trainer' and a toast confirms; the patient push follows the OD-11 contract.
- AC-6 Given Save Referral with none ticked while referrals exist, Then a confirmation 'Remove all referrals for {patient}?' (proposed) appears and on confirm the existing referrals are removed and the activity log records 'Removed all referrals for {patient}' (proposed wording; the FRD states only the removal).
- AC-7 Given nothing changed since load, Then Save does nothing harmful (no duplicate activity; the button may stay enabled but the server treats it as no-op).
- AC-8 Given two users change the same patient's referrals, Then the latest save wins with a version check: a stale save gets 'This patient's referrals were changed by someone else. Review and save again.' (proposed) and the card reloads.
- AC-9 Given a patient outside scope, Then the card never appears and a replayed save returns 403/404.
- AC-10 Given double-click, Then one save and one activity entry.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications (patient push contract OD-11)  [ ] API adapter  [ ] Accessibility (checkbox group labelled)  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_REFERRALS_TITLE | Referrals | Page title |
| ENDO_REFERRALS_SUBTITLE | Counsellor → endocrinologist → dietitian / personal trainer. After reviewing the patient and their OASIS score, advise who else they need — it unlocks those calendars in the patient app. | Subtitle |
| ENDO_REFERRALS_SCORE | {score}% {band} | Card score |
| ENDO_REFERRALS_SCORE_NONE | — | Score before steps 1–5 are complete |
| ENDO_REFERRALS_HIGHEST_DOMAINS | Highest domains | Section label (proposed) |
| ENDO_REFERRALS_DOMAIN_VALUE | {domain} {percent}% | Domain chip |
| ENDO_REFERRALS_REFER_TO | Refer to | Field label |
| ENDO_REFERRALS_DIETITIAN | Dietitian | Checkbox |
| ENDO_REFERRALS_TRAINER | Personal trainer | Checkbox |
| ENDO_REFERRALS_PSYCHOLOGIST | Psychologist | Checkbox |
| ENDO_REFERRALS_SAVE_BUTTON | Save Referral | Button |
| ENDO_REFERRALS_SAVED_TOAST | Referral saved for {patient}. | Toast (proposed) |
| ENDO_REFERRALS_CLEAR_CONFIRM | Remove all referrals for {patient}? | Confirm (proposed) |
| ENDO_REFERRALS_STALE_ERROR | This patient's referrals were changed by someone else. Review and save again. | Conflict (proposed) |
| ENDO_REFERRALS_EMPTY | No patients to refer. | Empty (proposed) |
| ENDO_REFERRALS_ACTIVITY_REFERRED | Referred {patient} to {consultants} | Activity entry (FRD) |
| ENDO_REFERRALS_ACTIVITY_CLEARED | Removed all referrals for {patient} | Activity entry (proposed) |
| existing | PATIENT_ONBOARDING_* badges, PATIENT_OASIS_DOMAIN_* names (SHR-004) | Card |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-027-01 | Component | P1 | Page | Read subtitle | Exact text with 'personal trainer' | AC-1 |
| TC-END-027-02 | Component | P1 | Patient 57% High complete; patient steps 1–5 incomplete (3/5) | Render | Score/band/badge; '—' and 'Awaiting patient (3/5)' | AC-2 |
| TC-END-027-03 | Unit | P0 | Domains %: Body & weight 73, Comorbidities 64, Lifestyle 55, Mental health 40, Quality of life 50, Body composition 60, labs not entered | Compute top 3 | 73, 64, 60 (Body composition); labs excluded; a second case with QoL 60 and Body composition 60 resolves the tie by domain order (QoL first) | AC-3 |
| TC-END-027-04 | Unit | P1 | Only 2 scored domains | Compute | 2 chips | AC-3 |
| TC-END-027-05 | Component | P0 | Current referral: Dietitian | Render | Dietitian pre-ticked only | AC-4 |
| TC-END-027-06 | E2E | P0 | Tick Dietitian + Personal trainer | Save | Saved; activity 'Referred Anita Shah to Dietitian, Personal trainer'; calendars unlocked in app fixture | AC-5 |
| TC-END-027-07 | E2E | P0 | Referrals exist; untick all | Save, confirm | Referrals removed; calendars locked in fixture; activity cleared text | AC-6 |
| TC-END-027-08 | API | P2 | No changes | Save twice | No duplicate activity rows | AC-7 |
| TC-END-027-09 | API | P1 | Two sessions | Both save different sets | Second gets stale message; card reloads | AC-8 |
| TC-END-027-10 | Authz | P0 | Other-clinic patient | POST referral | 403/404; no card in list | AC-9 |
| TC-END-027-11 | Component | P1 | Slow API | Double-click | One request | AC-10 |
| TC-END-027-LBL | Component | P1 | Labels | Label check | Pass | all |

**Update 2026-12-16 (ERP guide v3)** — Unblocked: `referrals.cards` and `save` (C24). Details in [ERP-API-V3-IMPACT.md](../../ERP-API-V3-IMPACT.md).

**Progress notes (2026-12-16)** — Built on `portal.referrals.cards` and `save` (C24). Differences from the task text, from the ERP guide: Psychologist is not offered (the ERP refuses it), the ERP name "Gym coach" shows as "Personal trainer", saves are last-write-wins with no version token (so no stale-save message), and nothing unlocks in the patient app and the patient is not told (P18): the care team of that role gets a bell notice. The subtitle was shortened to say so. Removing every referral asks first. One card per patient, paged by the ERP (20 per page, sorted by name); the list has no search.

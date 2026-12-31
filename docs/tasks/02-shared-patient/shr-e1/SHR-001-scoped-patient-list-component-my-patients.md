# SHR-001 — Scoped patient list component (My Patients)

| Field | Value |
| ----- | ----- |
| Epic | SHR-E1 |
| Portal | Shared (Endocrinologist home; Dietitian "My patients") |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (uses SHR-011 fixture adapter until OD-1 resolved) |
| Depends on | SHR-013, SHR-011, FND UI primitives (table, chip, pager, search), FND-001/FND-004 |
| FRD reference | Endo §3, §3.1, §3.2, §2.4; Dietitian §4, §4.1, §4.2, §2.4 |

**ERP guide v2 (2026-12-15)** — The list row `flag` is now `{reasons, since}` or null (shown in the Flag column, title "Open since <day>"), the Flagged chip finds patients with an open flag, and a new onboarding status `Skipped by patient` exists (badge "Skipped by patient"). Without the new status the list failed with a contract error. Done in code.

**Progress (2026-12-14)** — Built: `src/components/patient/patient-list.tsx` on `ListScreen` (server mode) and `GET /api/patients`; pages `/home` (home) and `/patients`. Chip is kept in the URL (`chip`), and `useListState` now preserves parameters it does not own. Tests TC-SHR-001-03, 09, 10, 11, 13, 16, 17. Open: Flag column shows "—" because the ERP sends no flag yet (always null; AC-8 waits on the wellbeing-flag endpoint); Flagged chip is always empty; sort is fixed to last modified (ERP); details route `/…/patients/<id>` is SHR-002; footer shows the clinic names joined, not the active-clinic switch; not checked in a browser; responsive column collapse not done.

**Description.** The list of patients a staff member may see, reused by Endocrinologist (home screen) and Dietitian (sidebar "My patients"). Same columns, chips, empty state, footer and pager; only the data scope differs and is enforced by the server (Endo: patients of assigned clinics; Dietitian: patients with the dietitian in their care team). No admin-only actions: the '+ Add patient' button is never rendered by this component.

**Scope**
- In: list component, subtitle with N pending, search by ID/name, single-select filter chips, sort, pager (20/100/500/2500), row click navigation, loading/empty/error states, URL-synced state (search, chip, page, size, sort) so '← Patients' restores the list.
- Out: scope computation (server, SHR-011), Patient Details (SHR-002), Admin portal list, add/edit patient.

**Acceptance criteria**
- AC-1 Given an Endocrinologist assigned to 'Clinic A · Surat' and 'Clinic B · Ahmedabad', When My Patients opens, Then only patients whose clinic is A or B are listed; no '+ Add patient' button exists in the DOM.
- AC-2 Given a Dietitian, When My patients opens, Then only patients that have this dietitian in their care team are listed (a patient in the same clinic but with another dietitian is absent), and no '+ Add patient' button exists in the DOM.
- AC-3 Given the list loads, Then the columns are, in order: Full Name (name with ID 'FXO-NNNN' below), Onboarding, Score, Status, Next Visit, Flag.
- AC-4 Given a patient with steps 1–5 incomplete (2 of 5 done), Then Onboarding shows grey 'Awaiting patient (2/5)' and Score shows '—'. Given steps 1–5 done and 6–7 not, Then amber 'Pending clinic · 6–7' and the score and band are shown. Given all 7 done, Then green 'Onboarding complete'.
- AC-5 Given scores 10, 25, 40, 57, 80, Then the Score cell shows '10% Minimal' (green), '25% Low' (green), '40% Moderate' (blue), '57% High' (amber), '80% Very high' (red). Band is never conveyed by colour alone (the band word is always rendered).
- AC-6 Given Status, Then 'Active' or 'Inactive' is shown (Inactive patients are still listed; they keep history).
- AC-7 Given Next Visit, Then it reads 'DD MMM · HH:MM · In-person' or '... · Online' or '—'.
- AC-8 Given an open wellbeing flag, Then Flag shows the latest open flag text such as 'Persistent nausea · 3 days'; with none it shows '—'.
- AC-9 Given the chips All, Onboarding pending, Onboarding complete, Active, Inactive, Flagged, Then exactly one is active at a time; 'All' is the default; selecting a chip replaces the previous selection and resets the page to 1. 'Onboarding pending' = Awaiting patient or Pending clinic. 'Flagged' = has an open wellbeing flag.
- AC-10 Given the filters return no rows, Then the list shows 'No patients match these filters.' and the footer shows '0 of M · <clinic>'.
- AC-11 Given the subtitle, Then it reads: 'Patients assigned to you · <clinic>. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. N patients still pending.' where N is the count of in-scope patients whose onboarding is not complete (whole scope, not the current page or chip).
- AC-12 Given 57 in-scope patients, page size 20, page 1, Then the footer shows '20 of 57 · Clinic A · Surat' and the pager offers page sizes 20, 100, 500, 2500 (default 20). M is the in-scope total after search/chip, never a global total.
- AC-13 Given the user types 'fxo-004' or 'sharma' (any case), Then rows are filtered case-insensitively by ID or name (server-side); the result updates after a 300 ms debounce and an earlier slower response never overwrites a later one.
- AC-14 Given the default sort, Then rows are ordered by 'Last updated on' descending; the order is stable across pages.
- AC-15 Given a row, When clicked (or Enter on the focused name link), Then the portal-provided `patientDetails(id)` route opens; the list state is kept in the URL so '← Patients' returns to the same chip, search and page.
- AC-16 Given the request fails, Then an inline error with a Try again action is shown using the generic ERR label for network/server failures; the previous rows are not shown as if current.
- AC-17 Given the pending count is 1, Then the sentence reads '1 patient still pending.' (proposed singular wording); when 0, '0 patients still pending.'

**Checklist**
- [ ] Dev  [ ] Labels  [ ] Authorization (scope is server-derived; component sends no clinic/care-team param)  [ ] Audit (N/A: read only)  [ ] Notifications (N/A)  [ ] API adapter (list/search/count via SHR-011)  [ ] Accessibility (table semantics, chip group as radio group, row link focusable, band text not colour only, 4.5:1 contrast on badges)  [ ] Responsive (columns collapse to name/onboarding/score on <768 px; horizontal scroll otherwise)  [ ] Tests written  [ ] Docs

**UI labels** (reuses SHR-013 keys for badges, bands, score, status, next visit)

| Key | English value | Where used |
| --- | ------------- | ---------- |
| PATIENT_LIST_TITLE | My Patients | Page title (Dietitian portal passes its own nav label 'My patients' from SHELL) |
| PATIENT_LIST_SUBTITLE | Patients assigned to you · {clinic}. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. {pending} | Subtitle |
| PATIENT_LIST_PENDING_COUNT_LABEL | {count} patients still pending. | {pending} for count != 1 |
| PATIENT_LIST_PENDING_COUNT_ONE_LABEL (proposed) | 1 patient still pending. | {pending} for count = 1 |
| PATIENT_LIST_COLUMN_NAME | Full Name | Column |
| PATIENT_LIST_COLUMN_ONBOARDING | Onboarding | Column |
| PATIENT_LIST_COLUMN_SCORE | Score | Column |
| PATIENT_LIST_COLUMN_STATUS | Status | Column |
| PATIENT_LIST_COLUMN_NEXT_VISIT | Next Visit | Column |
| PATIENT_LIST_COLUMN_FLAG | Flag | Column |
| PATIENT_LIST_FILTER_ALL_CHIP | All | Chip |
| PATIENT_LIST_FILTER_ONBOARDING_PENDING_CHIP | Onboarding pending | Chip |
| PATIENT_LIST_FILTER_ONBOARDING_COMPLETE_CHIP | Onboarding complete | Chip |
| PATIENT_LIST_FILTER_ACTIVE_CHIP | Active | Chip |
| PATIENT_LIST_FILTER_INACTIVE_CHIP | Inactive | Chip |
| PATIENT_LIST_FILTER_FLAGGED_CHIP | Flagged | Chip |
| PATIENT_LIST_EMPTY | No patients match these filters. | Empty state |
| PATIENT_LIST_FOOTER_LABEL | {shown} of {total} · {clinic} | Footer |
| PATIENT_LIST_FLAG_TEXT_LABEL | {effect} · {duration} | Flag cell |
| PATIENT_LIST_FLAG_DURATION_DAYS_LABEL | {n} days | Flag duration |
| PATIENT_LIST_FLAG_DURATION_ONE_DAY_LABEL (proposed) | 1 day | Flag duration |
| PATIENT_LIST_TABLE_ARIA | Patients | Table aria-label |
| PATIENT_LIST_FILTERS_ARIA | Filter patients | Chip group aria-label |
| PATIENT_LIST_ROW_OPEN_ARIA | Open details for {name} | Name link aria-label |
| PATIENT_LIST_SEARCH_PLACEHOLDER | Search by ID or name | Search input (if COMMON_SEARCH_* has no equivalent; otherwise existing: COMMON_SEARCH_*) |
| existing: COMMON_PAGER_* | page size buttons, 'N of M' paging, prev/next | Pager |
| existing: ERR_* (FND-001/FND-004) | network/server/forbidden errors, Try again | Error state |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-SHR-001-01 | E2E | P0 | Endo E1 assigned to Clinic A, B; patients: 30 in A, 10 in B, 5 in Clinic C | Sign in as E1, open My Patients | 40 patients total (footer '20 of 40 · Clinic A · Surat, Clinic B · Ahmedabad' by OD-new-SHR-2 default); none from Clinic C; no '+ Add patient' | AC-1, AC-12 |
| TC-SHR-001-02 | Authz | P0 | Dietitian D1 on care team of 12 patients; 3 other patients in same clinic with dietitian D2 | Sign in as D1, open list; call list API with `clinic=` tampered | 12 rows; D2's patients never returned even when query is tampered | AC-2 |
| TC-SHR-001-03 | Component | P0 | Fixture with the 3 onboarding states | Render rows | Badges: grey 'Awaiting patient (2/5)' + '—'; amber 'Pending clinic · 6–7' + '57% High'; green 'Onboarding complete' | AC-4 |
| TC-SHR-001-04 | Component | P1 | Fixture scores 10,25,40,57,80 | Render | '10% Minimal','25% Low','40% Moderate','57% High','80% Very high' with green/green/blue/amber/red tokens; word always present | AC-5 |
| TC-SHR-001-05 | Component | P1 | Fixture: Active, Inactive, next visit, flag, no flag | Render | 'Active'/'Inactive'; '12 Dec · 14:05 · Online'; 'Persistent nausea · 3 days'; '—' for none | AC-6, AC-7, AC-8 |
| TC-SHR-001-06 | Component | P0 | 6 chips | Click 'Flagged' then 'Inactive' | Only one chip has aria-checked true at a time; page resets to 1; request filter changes accordingly | AC-9 |
| TC-SHR-001-07 | Component | P1 | Filter returns 0 rows of 57 | Select chip | 'No patients match these filters.'; footer '0 of 57 · Clinic A · Surat' | AC-10 |
| TC-SHR-001-08 | Component | P1 | 57 pending-eligible; 9 not complete | Render subtitle | Contains '9 patients still pending.'; with 1 -> '1 patient still pending.'; with 0 -> '0 patients still pending.' | AC-11, AC-17 |
| TC-SHR-001-09 | Component | P1 | 57 patients | Page 1 size 20; switch to 100; 2500 | '20 of 57 ...'; '57 of 57 ...'; page-size buttons 20/100/500/2500 with 20 default | AC-12 |
| TC-SHR-001-10 | Component | P1 | Mock API with delayed first response | Type 'fxo-004', then 'sharma' quickly | Debounced; final rows match 'sharma' only; stale response discarded | AC-13 |
| TC-SHR-001-11 | API | P2 | 3 patients with different last-updated | Load default | Order is last-updated desc; page 2 continues without duplicates | AC-14 |
| TC-SHR-001-12 | E2E | P0 | List on page 2, chip 'Active', search 'sh' | Click a row, then '← Patients' | Details open; back restores chip, search and page 2 | AC-15 |
| TC-SHR-001-13 | Component | P1 | API returns 500 | Load | Inline generic error + Try again; no stale rows; retry reloads | AC-16 |
| TC-SHR-001-14 | A11y | P1 | Rendered list | Keyboard only: Tab to chips, arrow keys, Tab to row link, Enter; screen-reader pass | Chip group arrows work; row link announces 'Open details for <name>'; focus visible; contrast >= 4.5:1 | AC-3, AC-15 |
| TC-SHR-001-15 | Component | P2 | 375 px viewport | Render | Reduced columns, no horizontal overflow of the page | responsive |
| TC-SHR-001-16 | Authz | P0 | Endo E1 (Clinic A) | Open `/patients?clinic=C&page=1` and `?scope=all` | Params ignored or rejected; only Clinic A data | AC-1 |
| TC-SHR-001-LBL | Unit | P1 | none | Label check | All keys exist in uiLabels.ts and ui-labels-en.json; no hard-coded English with keys swapped to key names | all |

Status transition notes: none.

**Progress note (2026-12-29, found on the dev ERP)** — Two list bugs fixed from real rows: (1) the Score cell was hidden unless `sections_done` was exactly 5, but the ERP reports 4 for a complete record, so a finished patient (25% Low) showed a dash; it now shows the score whenever the record is not "Awaiting patient" and the ERP sent one; (2) Next visit always read "In-person" because the code compared the mode to "Online" while the ERP sends `online` / `in_person`; the check is now case-insensitive. Test TC-SHR-001-35 (fails on the old code). Checked with unit tests only; not checked in a browser. The count of sections done is not used once a record is complete, so nothing is asked of the ERP.

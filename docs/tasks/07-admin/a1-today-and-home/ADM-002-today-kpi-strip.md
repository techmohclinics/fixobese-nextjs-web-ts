# ADM-002 — Today KPI strip

| Field | Value |
| ----- | ----- |
| Epic | A1 Today and home |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | Red flags tile needs ERP C23/C26/C27 (wellbeing flags, `flag` always null); the tile shows '—' until then |
| Depends on | FND-005, SHR-011, ADM-001, ADM-005 |
| FRD reference | No FRD section covers the Today dashboard; source is the Figma 'Admin home' design and src/nav/admin.ts (see Open question); ERP guide 'What isn't built yet' |

**Description** — A strip of four KPI tiles on the Today home: Appointments today, First-consult requests, Red flags open, Counsellor consults open. Sources: Appointments today = `portal.scheduling.appointments` / `day_view` for today (needs `appointment.view`); First-consult requests = `new` count of `portal.scheduling.callbacks_list` (needs `callback.work`); Counsellor consults open = counselling visits of today not yet recorded (`portal.scheduling.consultations`, needs `appointment.view`); Red flags open = wellbeing flags, which the ERP has not built (C23, C26, C27), so the tile shows '—'. A tile whose capability the user lacks is not drawn. Open question 1: exact definition of 'Counsellor consults open' (today only, or all not-yet-completed?). Open question 2: does 'Red flags open' count flags of all clinics for the Super-admin and of linked clinics for Admin (assumed: yes, scope follows the role).

**Scope** — In: four tiles, per-tile loading/error isolation, capability gating, link from each tile to its screen, refresh every 60 s while the tab is visible. Out: Flag data itself (ERP C23/C26/C27), screens the tiles link to.

**Acceptance criteria**
- AC-1 Given the user holds `appointment.view`, When the strip loads, Then 'Appointments today' shows the count of today's visits in clinic time for the user's scope.
- AC-2 Given the user holds `callback.work`, When the strip loads, Then 'First-consult requests' shows the `new` count from `portal.scheduling.callbacks_list` and links to Counselling sessions (/counselling-sessions).
- AC-3 Given the ERP returns `flag: null` for every patient (feature not built), When the strip loads, Then 'Red flags open' shows '—' and is not a link.
- AC-4 Given the user lacks the capability behind a tile, When the strip renders, Then that tile is not drawn and no request for its data is made.
- AC-5 Given one tile's request fails, When the strip renders, Then only that tile shows an error state with a retry control; the other tiles stay usable.
- AC-6 Given the tab is visible, When 60 seconds pass, Then the tiles refetch; when the tab is hidden polling pauses.
- AC-7 Given the count is 0, When rendered, Then '0' is shown (not '—').

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_KPI_APPOINTMENTS_TODAY_LABEL | Appointments today | Tile caption |
| ADMIN_KPI_FIRST_CONSULT_REQUESTS_LABEL | First-consult requests | Tile caption |
| ADMIN_KPI_RED_FLAGS_OPEN_LABEL | Red flags open | Tile caption |
| ADMIN_KPI_COUNSELLOR_CONSULTS_OPEN_LABEL | Counsellor consults open | Tile caption |
| ADMIN_KPI_VALUE_ARIA | {label}: {value} | Tile value aria-label |
| ADMIN_KPI_ERROR | Could not load. Try again. | Per-tile error |
| existing: PATIENT_VALUE_NONE_LABEL | — | Red flags tile until ERP ships flags |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-002-01 | API | P1 | Mock day_view with 7 visits | Load strip | Appointments today = 7 | AC-1 |
| TC-ADM-002-02 | API | P1 | callbacks_list new=4 | Load strip; click tile | 4; navigates to counselling sessions | AC-2 |
| TC-ADM-002-03 | Component | P1 | All patients flag=null | Load strip | '—', not clickable | AC-3 |
| TC-ADM-002-04 | Authz | P0 | User without callback.work | Load strip | Tile absent; no callbacks_list call in network log | AC-4 |
| TC-ADM-002-05 | Component | P1 | consultations returns 500 | Load strip | Only that tile errors; others fine; retry works | AC-5 |
| TC-ADM-002-06 | Component | P2 | Fake timers | Advance 60 s visible, then hidden | Refetch once; no refetch while hidden | AC-6 |
| TC-ADM-002-07 | Component | P2 | Zero visits | Load strip | '0' shown | AC-7 |
| TC-ADM-002-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-17)** — Built `kpi-strip.tsx` on the Today home. Appointments today (`counts.today` of the appointments list), First-consult requests (`new` count of callbacks_list, links to /counselling-sessions) and Counsellor consults open (today's counselling visits that are Booked, Moved or Awaiting Outcome; Open question 1 assumed today only) each load and fail on their own with a Try again button. Red flags open shows '—' and is not a link until ERP C23/C26/C27 exist. A tile is drawn, and requested, only with its capability (`appointment.view`, `callback.work`, `wellbeing.view`). Tiles refetch every 60 s while the tab is visible. Tests TC-ADM-002-01 to 08 pass. Open: Open questions 1 and 2 need an answer; the flags count needs the ERP.

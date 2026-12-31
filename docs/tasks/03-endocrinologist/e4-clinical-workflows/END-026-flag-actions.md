# END-026 — Flag actions

| Field | Value |
| ----- | ----- |
| Epic | E4 Clinical workflows |
| Portal | Endocrinologist |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (action endpoint; effect on admin Flags queue) |
| Depends on | END-025, END-029 |
| FRD reference | Endocrinologist.txt 7.2, 4.1 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Flag actions are not built (ERP C26). Nothing to call yet. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**ERP guide v2 (2026-12-15)** — `portal.wellbeing_flags.action` (capability `wellbeing_flag.action`, Endocrinologist) closes a flag; `portal.wellbeing_flags.escalate` (capability `wellbeing_flag.escalate`, Clinic Admin) leaves it open. Both are in the guide now.

**Description** — Row actions on a flag: Review (opens the patient's details to read wellbeing history and prescriptions) and Mark Actioned (clears the flag from this list, the patient list and the admin's Flags queue; activity entry).

**Scope** — In: both actions, confirmation, concurrency, cache invalidation. Out: flag creation, admin queue UI.

**Acceptance criteria**
- AC-1 Given a row, When Review is pressed, Then Patient Details opens on Overview for that patient (wellbeing card visible).
- AC-2 Given Mark Actioned, When pressed, Then a confirmation 'Mark this flag as actioned for {patient}?' appears (proposed; OD-new-22) and on confirm the request is sent once.
- AC-3 Given the server confirms, Then the row disappears, the patient list 'Flag' column returns '—' (when it was the only open flag) and the Flagged chip no longer includes the patient, and the admin Flags queue no longer lists it.
- AC-4 Given the action, Then the activity log records 'Actioned the wellbeing flag for Anita Shah (Persistent nausea · 3 days)' with actor, role and UTC timestamp, and the audit trail records the update.
- AC-5 Given two endocrinologists click Mark Actioned on the same flag, Then the first wins, the second receives a conflict and sees 'This flag was already actioned.' (proposed), the row disappears for both and exactly one activity entry exists.
- AC-6 Given double-click, Then one request and one activity entry.
- AC-7 Given a flag of another clinic or already actioned/unknown id (replay), Then 403/404/409 and nothing changes.
- AC-8 Given a failure (network/5xx), Then the row stays, an error is shown and the action can be retried; no success without server confirmation.
- AC-9 Given the user's role is not Endocrinologist (or Admin via their own portal), Then Mark Actioned is rejected.

**Checklist** — [x] Dev  [x] Labels  [x] Authorization  [x] Audit  [x] Notifications (none; admin queue update is server-side)  [x] API adapter  [x] Accessibility (confirm dialog, row focus after removal)  [x] Responsive  [x] Tests written  [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ENDO_FLAGS_REVIEW_BUTTON | Review | Row action |
| ENDO_FLAGS_ACTION_BUTTON | Mark Actioned | Row action |
| ENDO_FLAGS_ACTION_CONFIRM | Mark this flag as actioned for {patient}? | Confirm (proposed) |
| ENDO_FLAGS_ACTION_TOAST | Flag actioned for {patient}. | Toast (proposed) |
| ENDO_FLAGS_ALREADY_ACTIONED_ERROR | This flag was already actioned. | Conflict (proposed) |
| ENDO_FLAGS_ACTIVITY_ACTIONED | Actioned the wellbeing flag for {patient} ({flag}) | Activity entry (FRD) |
| ENDO_FLAGS_REVIEW_ARIA | Review flag for {patient} | aria-label |
| ENDO_FLAGS_ACTION_ARIA | Mark flag for {patient} as actioned | aria-label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-END-026-01 | E2E | P1 | Flag row | Click Review | Patient Details Overview opens | AC-1 |
| TC-END-026-02 | Component | P1 | Row | Click Mark Actioned; Cancel; again confirm | Cancel: no request; confirm: one request | AC-2 |
| TC-END-026-03 | E2E | P0 | Single open flag for Anita Shah | Confirm | Row gone; patient list Flag '—'; Flagged chip excludes; admin queue (fixture) empty | AC-3 |
| TC-END-026-04 | API | P0 | Flag 'Persistent nausea · 3 days' | Action | Activity text exact; audit row | AC-4 |
| TC-END-026-05 | API | P0 | Two sessions same flag | Both confirm | One success, one conflict message, one activity row | AC-5 |
| TC-END-026-06 | Component | P1 | Slow API | Double-click | One request | AC-6 |
| TC-END-026-07 | Authz | P0 | Other clinic's flag / actioned flag / unknown id | POST action | 403/404/409; no change | AC-7 |
| TC-END-026-08 | Component | P1 | API 500 | Confirm | Row stays; error; retry works | AC-8 |
| TC-END-026-09 | Authz | P0 | Dietitian token | POST action | 403 | AC-9 |
| TC-END-026-LBL | Component | P1 | Labels | Label check | Pass | all |

**Progress notes (2026-12-15)** — Built: Review links to `/patients/{id}`; Mark Actioned confirms, then POSTs `/api/wellbeing-flags/action`. A 409 shows 'This flag was already actioned.' and drops the row. No idempotency key exists on the ERP side. The Mark Actioned button shows only with capability `wellbeing_flag.action`; the ERP enforces it.

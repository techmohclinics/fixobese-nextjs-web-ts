# ADM-004 — Action queue panel

| Field | Value |
| ----- | ----- |
| Epic | A1 Today and home |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | BACKLOG |
| Blocked by | Definitions of the three groups (Open question 1); 'New requests' from patient data-rights requests needs an ERP endpoint that does not exist (see ADM-035) |
| Depends on | FND-014, ADM-001, ADM-002, ADM-003, ADM-005 |
| FRD reference | No FRD section covers the Today dashboard; source is the Figma 'Admin home' design and src/nav/admin.ts (see Open question) |

**Description** — The 'Action queue' panel beside the schedule with three groups: Due within 24 h, New requests, Later this week. Neither FRD defines these groups. Open question 1: what is 'Due within 24 h' (visits starting in 24 h needing confirmation? call-backs overdue? patient requests due?) and 'Later this week' (the same items due later this week?). Open question 2: does 'New requests' mean call-back requests (`callbacks_list` status New, available now), patient data-rights requests (ADM-035, no ERP endpoint yet), or both. Proposed working definition for BA to confirm: New requests = New call-backs + New patient requests; Due within 24 h = patient requests with Reply-by in 24 h and visits awaiting outcome; Later this week = visits and requests dated within 7 days. Until confirmed this task stays BACKLOG and builds only the panel frame and the call-back source.

**Scope** — In: panel with three collapsible groups, counts, row links, empty and error states; call-back source now, data-rights source when ADM-035 ships. Out: The screens the rows open.

**Acceptance criteria**
- AC-1 Given New call-backs exist, When the panel loads, Then 'New requests' lists them (name, topic `help_with`, `received_at`) from `portal.scheduling.callbacks_list` with status New and shows the count.
- AC-2 Given a row is clicked, When activated, Then the user goes to Counselling sessions with that call-back preselected (`/counselling-sessions` link rule of the ERP notification feed).
- AC-3 Given the user lacks `callback.work`, When the panel renders, Then the call-back rows are not requested or drawn.
- AC-4 Given all groups are empty, When the panel renders, Then it shows 'Nothing needs your attention.'
- AC-5 Given patient requests are not yet available from the ERP, When the panel renders, Then the group shows only call-backs and no error, and the data-rights source is skipped without a console error.
- AC-6 Given the request fails, When the panel renders, Then a generic error with retry is shown (no raw message).

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_ACTION_QUEUE_TITLE | Action queue | Panel title |
| ADMIN_ACTION_QUEUE_DUE_24H_TITLE | Due within 24 h | Group heading |
| ADMIN_ACTION_QUEUE_NEW_REQUESTS_TITLE | New requests | Group heading |
| ADMIN_ACTION_QUEUE_LATER_THIS_WEEK_TITLE | Later this week | Group heading |
| ADMIN_ACTION_QUEUE_EMPTY | Nothing needs your attention. | Empty state |
| ADMIN_ACTION_QUEUE_ERROR | We could not load the action queue. | Error state |
| ADMIN_ACTION_QUEUE_COUNT_BADGE | {count} | Group count |
| ADMIN_ACTION_QUEUE_ROW_ARIA | {title}, {when} | Row aria-label |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-004-01 | API | P1 | 2 New call-backs | Load panel | 2 rows in New requests, count 2 | AC-1 |
| TC-ADM-004-02 | E2E | P2 | Row visible | Click | Counselling sessions opens with the call-back | AC-2 |
| TC-ADM-004-03 | Authz | P0 | No callback.work | Load panel | No call-back request, no rows | AC-3 |
| TC-ADM-004-04 | Component | P2 | All sources empty | Load panel | 'Nothing needs your attention.' | AC-4 |
| TC-ADM-004-05 | Component | P2 | Data-rights source absent | Load panel | Only call-backs; no error | AC-5 |
| TC-ADM-004-06 | Component | P1 | callbacks_list 500 | Load panel | Generic error + retry | AC-6 |
| TC-ADM-004-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

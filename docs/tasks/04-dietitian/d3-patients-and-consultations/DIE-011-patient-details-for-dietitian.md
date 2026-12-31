# DIE-011 — Patient Details for Dietitian

| Field | Value |
| ----- | ----- |
| Epic | D3 Patients and consultations |
| Portal | Dietitian |
| Type | Task |
| Priority | P1 |
| Initial status | BLOCKED (SHR-002..009, plan status from DIE-025) |
| Blocked by | SHR-002..SHR-009 |
| Depends on | SHR-002, SHR-003, SHR-004, SHR-005, SHR-006, SHR-007, SHR-008, SHR-009, DIE-018 (plan status service) |
| FRD reference | Dietitian.txt 5, 5.1, 5.2, 8.8 |

**Description** — Compose the shared Patient Details sections as read-only for the Dietitian and add the Dietitian's Diet Plan card (status, last published, "Open plan") plus an "Adjust plan"/targets entry. The dietitian cannot edit demographics, status, care team, OASIS answers or lab values and cannot prescribe.

**Scope** — In: role flags to SHR components (all read-only), Diet Plan card (component owned here, reused read-only by END), prescriptions card in view-only mode with note, comment box. Out: component internals (SHR tasks), plan builder (DIE-019+).

**Acceptance criteria**
- AC-1 Given a care-team patient, Then Details shows header ("← Patients" returns to previous list), Care team (read-only), Upcoming visits, OASIS, Lab values, Adherence (30 days), Wellbeing (last 3), Records, Comments & Activity, Prescriptions (view only) - and no edit, add, assign, activate/deactivate or schedule controls.
- AC-2 Given a patient who is not in the dietitian's care team, Then direct URL returns not-found and no data (server-enforced).
- AC-3 Given the prescriptions card, Then PDF chips ("RX-YYYY-NNNN.pdf") open the viewer with Download and Close, current medicines show the "Current" badge on the latest entry, and the card shows "View only — so you know" instead of a Prescribe button; no create/edit/issue API is reachable.
- AC-4 Given the Diet Plan card, Then it shows status Not set / Draft / Published, last published date-time (or "—") and "Open plan" which opens `/diet-plans/[patientId]`. Given the patient has no dietitian consult, Then the card shows status "Not set" and "Open plan" is disabled with the consult-required hint (DIE-002), because plans require a consult.
- AC-5 Given the comment box, Then an empty submit shows "Type a comment first"; a valid comment is stored and appears in the activity timeline with the dietitian's name.
- AC-6 Given diet adherence in the Adherence card, Then it is shown as returned by SHR-006 (planned meals logged from plan / planned meals; OD-new-D3 for the source) and the dietitian cannot change it.
- AC-7 Given the "Adjust plan"/"Set targets" link, Then it opens Macro targets with the patient preselected (consult patients only).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: server-side per-section; edit endpoints return 403 for this role
- [ ] Audit: comment creation audited
- [ ] Notifications: N/A
- [ ] API adapter: SHR-011 plus plan-status read from DIE-025 adapter
- [ ] Accessibility: inherits, card has heading and button names
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_DETAILS_PLAN_CARD_TITLE | Diet plan | Card title |
| DIET_DETAILS_PLAN_STATUS_LABEL | Plan status | Card field |
| DIET_DETAILS_PLAN_LAST_PUBLISHED_LABEL | Last published | Card field |
| DIET_DETAILS_PLAN_OPEN_BUTTON | Open plan | Button |
| DIET_DETAILS_PLAN_OPEN_DISABLED_HINT | Book a dietitian consult first to build a diet plan. | Tooltip when disabled |
| DIET_DETAILS_TARGETS_BUTTON | Adjust plan | Link to macro targets |
| DIET_PLAN_STATUS_NOT_SET_BADGE | Not set | Badge (owned here, reused by DIE-018) |
| DIET_PLAN_STATUS_DRAFT_BADGE | Draft | Badge |
| DIET_PLAN_STATUS_PUBLISHED_BADGE | Published | Badge |
| existing: PATIENT_*, MEDICINE_* (SHR-002..009), PATIENT_COMMENT_EMPTY_ERROR ("Type a comment first"), PATIENT_RX_VIEW_ONLY_NOTE ("View only — so you know") | — | Shared sections |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-011-01 | E2E | P0 | Care-team patient FXO-0042 | Open details | All sections visible; no edit controls anywhere | AC-1 |
| TC-DIE-011-02 | Authz | P0 | Patient not in care team | GET URL and section APIs | Not-found; no data | AC-2 |
| TC-DIE-011-03 | Authz | P0 | Dietitian | PUT demographics, status, care team, OASIS, lab; POST prescription | All 403 | AC-1,3 |
| TC-DIE-011-04 | E2E | P1 | Patient with Rx PDFs | Click chip | Viewer opens; Download and Close work; "View only — so you know" visible | AC-3 |
| TC-DIE-011-05 | Component | P0 | Plan Published 05 Dec 2026 10:30 | Render | Status Published, date-time, "Open plan" works | AC-4 |
| TC-DIE-011-06 | Component | P1 | No consult | Render | Not set, Open plan disabled with hint | AC-4 |
| TC-DIE-011-07 | E2E | P1 | — | Submit empty comment, then "Reduce rice portion" | "Type a comment first"; second appears in activity | AC-5 |
| TC-DIE-011-08 | Component | P2 | Adherence card | Render | Values from SHR-006; no controls | AC-6 |
| TC-DIE-011-09 | E2E | P1 | — | Click Adjust plan | Macro targets with patient preselected | AC-7 |
| TC-DIE-011-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24)
- Added the Diet plan card to the Dietitian's Patient details Overview: status Not set, Draft or Published, last published date and time (or a dash), Open plan to the plan screen and Adjust plan to Macro targets with the patient chosen. With no dietitian consult the status is Not set and Open plan is disabled with the reason. The rest of the details (care team, visits, prescriptions view only, comments) is the shared view-only composition. Tests TC-DIE-011-05, 06, 10, 11. Edit refusals for the role (TC-DIE-011-03) are the ERP's. Not checked in a browser or against the real ERP.

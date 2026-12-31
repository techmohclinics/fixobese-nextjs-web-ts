# DIE-016 — Save targets

| Field | Value |
| ----- | ----- |
| Epic | D4 Macro targets |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | DIE-014, DIE-009, DIE-002, FND-015, FND-017 |
| FRD reference | Dietitian.txt 7.4, 1.5; m3.txt 2 (rings) |

**ERP guide v2 (2026-12-15)** — `portal.nutrition.macro_targets` (read) and `portal.nutrition.save_macro_targets` (whole numbers, replaces today's targets) exist. Still blocked by DIE-014.

**Description** — Save the five targets for the selected consult patient with the dietitian and date recorded, as an effective-dated record, so the patient app updates immediately and Diet Tracking uses the new values from the save date forward while earlier days keep earlier targets.

**Acceptance criteria**
- AC-1 Given valid fields and a consult patient, When "Save targets" is clicked, Then the server stores the five values with savedBy (dietitian), savedAt and effectiveFrom = the save date in the clinic timezone; a history row is added (previous rows are never overwritten).
- AC-2 Given success, Then the toast "Targets saved · patient app updated" is shown only after the server confirms (including the patient-app update step) and the activity log receives "Saved macro targets for Anita Rao: 1600 kcal · 90 g protein".
- AC-3 Given the patient app update fails after the targets were stored, Then the success toast is not shown; the dietitian sees "Targets saved, but the patient app could not be updated yet. We will retry." and the update is retried server-side; no silent success.
- AC-4 Given a patient without a dietitian consult, Then Save is blocked with "Book a dietitian consult first — this patient uses the general RDA guide." and nothing is persisted.
- AC-5 Given any field invalid, Then Save is not sent and inline errors show (DIE-014).
- AC-6 Given Diet Tracking is opened afterwards, Then days before the save date use the old target and days from the save date onward use the new one (verified with DIE-008 `effectiveTarget`). A second save on the same date supersedes the first for that date and both remain in history.
- AC-7 Given double click or a retry after network failure, Then a single history record results (idempotency key per form submission, FND-017) and the second response returns the same record.
- AC-8 Given concurrent edit by another dietitian since the form loaded, Then the server returns a conflict and the user sees "These targets were changed by someone else. Reload to see the latest." with a Reload button; nothing is overwritten silently.
- AC-9 Given session timeout before save, Then unsaved data is discarded and the user is returned to sign-in (FND-011).
- AC-10 Given the save succeeds, Then the form becomes clean (no discard prompt) and shows "Last saved by Raj Chauhan on 08 Dec 2026".
- AC-11 Given audit, Then the audit trail receives user, role, action, record, timestamp (YYYY-MM-DDTHH:MM:SS.SSSZ) (FND-015).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: role + consult + care-team on API
- [ ] Audit: create of target record with actor and timestamp; activity log entry
- [ ] Notifications: patient app refresh (push not specified in FRD; ring updates on next load - confirm with mobile team)
- [ ] API adapter: `saveTargets` with idempotency key (contract pending)
- [ ] Accessibility: toast role=status, focus stays on button
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TARGETS_SAVE_BUTTON | Save targets | Button |
| DIET_TARGETS_SAVED_TOAST | Targets saved · patient app updated | Toast |
| DIET_TARGETS_ACTIVITY_SAVED | Saved macro targets for {patient}: {calories} kcal · {protein} g protein | Activity entry |
| DIET_TARGETS_APP_UPDATE_PENDING_WARNING | Targets saved, but the patient app could not be updated yet. We will retry. | Warning |
| DIET_TARGETS_CONFLICT_ERROR | These targets were changed by someone else. Reload to see the latest. | Conflict |
| DIET_TARGETS_RELOAD_BUTTON | Reload | Conflict action |
| DIET_TARGETS_LAST_SAVED | Last saved by {dietitian} on {date} | Meta text |
| existing: DIET_CONSULT_REQUIRED_ERROR (DIE-002); ERR_NETWORK, ERR_TIMEOUT (FND-001) | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-016-01 | E2E | P0 | FXO-0042 consult; fields 1600/90/200/55/25 | Save targets | Record with Raj Chauhan, today's date; toast "Targets saved · patient app updated"; activity "Saved macro targets for Anita Rao: 1600 kcal · 90 g protein" | AC-1,2 |
| TC-DIE-016-02 | API | P0 | App update step fails | Save | No success toast; warning shown; retry job queued; target stored once | AC-3 |
| TC-DIE-016-03 | API | P0 | FXO-0099 no consult | POST | Error mapped to "Book a dietitian consult first — this patient uses the general RDA guide."; no row | AC-4 |
| TC-DIE-016-04 | Component | P1 | Calories 4001 | Click Save | No request; inline error | AC-5 |
| TC-DIE-016-05 | E2E | P0 | Save 1800 on 3 Dec, 1500 on 4 Dec; log 1700 on both | Open Diet tracking 15 days | 3 Dec On target (1700 vs 1800 within band); 4 Dec Over 200 | AC-6 |
| TC-DIE-016-06 | API | P0 | Two saves on same date | Query history | Both kept; effective target = later | AC-6 |
| TC-DIE-016-07 | E2E | P0 | Slow network | Double-click Save; retry after timeout | Exactly one history row | AC-7 |
| TC-DIE-016-08 | API | P1 | Two dietitians load same form; A saves; B saves | B save | Conflict message with Reload | AC-8 |
| TC-DIE-016-09 | E2E | P1 | Unsaved edit; idle 30 min | Wait then try Save | Signed out; nothing stored | AC-9 |
| TC-DIE-016-10 | Component | P2 | After save | Inspect | Form clean; "Last saved by Raj Chauhan on 08 Dec 2026" | AC-10 |
| TC-DIE-016-11 | Authz | P0 | Endocrinologist and Personal trainer sessions | POST save | 403 | AC-1 |
| TC-DIE-016-12 | API | P1 | Audit | Save | Audit row with user, role, action, record, ISO timestamp | AC-11 |
| TC-DIE-016-LBL | Component | P1 | keys | Label check | Pass | all |

## Completed (2026-12-24)
- Save posts today's five targets (`nutrition.save_macro_targets`); the success message shows only after the ERP answers, then the card reloads and shows "Last saved by … on …". Differences from the card: the ERP has no concurrent-edit conflict and no separate patient-app step (a second save the same day replaces the first, last save wins), so AC-3, AC-7 and AC-8 have nothing to build; the audit entry is the ERP's. A failed save keeps the typed values. Tests TC-DIE-016-01, 02, 10 to 13. Not checked in a browser or against the real ERP.

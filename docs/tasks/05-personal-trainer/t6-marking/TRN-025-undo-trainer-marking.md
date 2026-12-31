# TRN-025 — Undo trainer marking

| Field | Value |
| ----- | ----- |
| Epic | T6 Marking |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | OD-6, OD-8 |
| Depends on | TRN-024, TRN-030 |
| FRD reference | Gym_Trainer.txt 6.1 (Undo); m1.txt 4.1; DEVELOPMENT_PLAN 13.1 #3 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Exercise logs are not built (ERP B22 to B28). Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — "Undo" removes the trainer's marking. Available until the end of the same day in the clinic's local time (Undo window setting, documented default end of day). After the cutoff the button is hidden or disabled.

**Scope** — In: Undo action, cutoff evaluation on server, timezone boundary, effect on patient's earlier entry, audit. Out: undo of patient markings (not allowed).

**Acceptance criteria**
- AC-1 Given a trainer marking made today (clinic local date), Then Undo is shown on that exercise until 23:59:59 clinic local time.
- AC-2 When Undo is confirmed, Then the trainer's marking is removed, the exercise becomes unmarked unless a patient entry existed before: in that case the patient's entry is restored as the active marking (it was kept in history), and the patient app returns to "Marked by you" or unmarked accordingly; toast "Marking removed".
- AC-3 Given the clinic-local day has ended (00:00:00 next day), Then Undo is hidden on the screen and the server rejects an Undo request with "Undo is no longer available for this marking." even if the page was left open from before midnight.
- AC-4 Timezone boundary: with clinic timezone Asia/Kolkata (UTC+5:30) a marking at 23:50 IST (18:20 UTC) can be undone at 23:59 IST and not at 00:00 IST; the browser timezone of the trainer is ignored; DST-free zone assumed, but the cutoff function is tested with a DST zone.
- AC-5 If the Undo window setting is later supplied (e.g. fewer hours), the shorter window applies from the setting's activation.
- AC-6 Undo is only for the trainer's own markings of exercises the trainer is currently allowed to access (scope, TRN-002); another trainer cannot undo it.
- AC-7 Confirmation dialog "Remove your marking?" and double submit is idempotent; an audit record (actor, role, exercise, date, action undo) is stored.
- AC-8 The patient is not pushed; app state refreshes on next load (no event defined in the FRD).
- AC-9 Phone/tablet: Undo button and dialog buttons >= 48 px.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: scope, trainer author
- [ ] Audit: undo and denied undo
- [ ] Notifications: none (documented)
- [ ] API adapter: `undoMarking`, `getTrainerSettings.undoWindow`
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_UNDO_BUTTON | Undo | button |
| TRAINER_UNDO_CONFIRM_TITLE | Remove your marking? | dialog |
| TRAINER_UNDO_CONFIRM_BODY | {exercise} will go back to not marked. | dialog |
| TRAINER_UNDO_CONFIRM_RESTORE_BODY | {exercise} will go back to {patient}'s entry. | dialog (patient entry existed) |
| TRAINER_UNDO_CONFIRM_BUTTON | Remove marking | button |
| TRAINER_UNDO_DONE_TOAST | Marking removed | toast |
| TRAINER_UNDO_EXPIRED_ERROR | Undo is no longer available for this marking. | error |
| TRAINER_UNDO_AVAILABLE_HELPER | You can undo this until the end of today. | helper |
| TRAINER_UNDO_ERROR | We couldn't remove the marking. Try again. | error |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-025-01 | E2E | P0 | Marked today 11:20 IST | Look at exercise | Undo visible with helper | AC-1 |
| TC-TRN-025-02 | E2E | P0 | Trainer-only marking | Undo, confirm | Unmarked; toast "Marking removed" | AC-2 |
| TC-TRN-025-03 | API | P0 | Patient marked 09:10, trainer replaced 11:20 | Undo | Patient entry active again; patient sees "Marked by you" | AC-2 |
| TC-TRN-025-04 | Unit | P0 | Fake clock IST 23:59:59 and 00:00:00 next day | Cutoff fn | Allowed; rejected | AC-3, AC-4 |
| TC-TRN-025-05 | E2E | P0 | Page opened 23:55, now 00:01 | Click Undo | Server rejects "Undo is no longer available for this marking."; button hidden after refresh | AC-3 |
| TC-TRN-025-06 | Unit | P0 | Browser TZ America/New_York, clinic Asia/Kolkata; marking 18:20 UTC | Evaluate at 18:29 UTC and 18:30 UTC | Allowed at 18:29:59 (23:59:59 IST); rejected at 18:30:00 | AC-4 |
| TC-TRN-025-07 | Unit | P2 | DST zone fixture, 25-hour day | Cutoff fn | Cutoff is local midnight | AC-4 |
| TC-TRN-025-08 | Unit | P2 | Undo window setting 2 hours | Mark 10:00, undo 11:59 / 12:01 | Allowed / rejected | AC-5 |
| TC-TRN-025-09 | Authz | P0 | Marking by trainer A | Trainer B (patient also assigned) and unassigned trainer undo | 403/404; audit denied | AC-6 |
| TC-TRN-025-10 | API | P1 | Undo double submit | Send twice | One undo; second returns same result | AC-7 |
| TC-TRN-025-11 | E2E | P2 | 375 / 768 viewports | Undo | Buttons >= 48 px | AC-9 |
| TC-TRN-025-LBL | Unit | P1 | none | Label check | Keys exist | all |

**Status transition notes** — QA must run midnight boundary cases with the deterministic clock; UAT confirms cutoff with product owner (OD-6).

## Progress (2026-12-24)
- Built: Undo on a row when the ERP says `can_undo` (the trainer's own marking, made today; the ERP uses the clinic day, the trainer's browser time is never used), a confirm "Remove your marking?", the toast "Marking removed", and our own wording for "Undo is no longer available for this marking." and "Only the person who marked it can undo it."; a retry after a lost answer (the ERP says already removed) reloads the day and counts as done. Tests TC-TRN-025-01, 03 and TC-TRN-025-30.
- Differences from the card: the ERP does **not** bring the patient's earlier entry back on undo; the exercise becomes unmarked and the patient's values stay in the history (ERP question 52). The cutoff, the window setting and the audit record are the ERP's, so the DST-zone cutoff test is not ours. No Idempotency-Key (question 53).
- Not checked in a browser or against the real ERP.

## Update (2026-12-29)
- `undo_marking` takes an Idempotency-Key too (answer 53): the route now needs an `Idempotency-Key` header (a 400 without one) and sends it on to the ERP; the screen makes a new key for each tap (marking and undo toggle, so a reused key would return the old answer and change nothing). Test TC-TRN-024-31. A retry after a lost answer still ends in `not_marked`, treated as done. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

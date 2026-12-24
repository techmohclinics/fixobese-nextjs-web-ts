# TRN-012 — Exercise library list and view

| Field | Value |
| ----- | ----- |
| Epic | T4 Exercise library |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none (adapter stub) |
| Depends on | TRN-002, TRN-030, FND-013, FND-016 (safe link) |
| FRD reference | Gym_Trainer.txt 7; DEVELOPMENT_PLAN 5.C.5 |

**Description** — Read-only list of the Exercises master with search and filters, plus a View panel with description and demo video link. Defines the tracking type labels reused by the builder.

**Scope** — In: table/cards, search by name, filters body part/type/tracking, view panel, safe demo-video link. Out: new exercise (TRN-013); editing others' exercises (not allowed); the "Shown to patients" switch (read-only here).

**Acceptance criteria**
- AC-1 Columns: Exercise, Body part, Type, Tracking, Default target, Equipment, Shown to patients (Yes/No), Added by.
- AC-2 Default target reads by tracking: "3 sets × 12 reps", "3 sets × 12 reps · 5 kg", "15 reps", "30 min".
- AC-3 Search by exercise name is case-insensitive, partial, server-side; no match shows "No exercises match your search."
- AC-4 Filters Body part, Type and Tracking (four tracking values) combine with search; Clear filters resets.
- AC-5 "View" opens a panel with name, body part, type, tracking, default target, equipment, description and a "Watch demo" link; the link opens in a new tab with `rel="noopener noreferrer"` only for http/https URLs; any other scheme is shown as plain text, not a link (FND-016).
- AC-6 Inactive/archived exercises are shown only when the Status filter "Include inactive" is on, marked "Inactive"; default hides them.
- AC-7 Trainer sees no Edit/Deactivate/Delete on rows; own exercises show Edit only after TRN-013 rules (see TRN-013 AC-6).
- AC-8 Empty library: "No exercises in the library yet."
- AC-9 Phone/tablet: cards, filter sheet, view panel full screen on phone.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: read only; clinic scope per shared master boundaries (OD in DEVELOPMENT_PLAN 10)
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter: `listExercises`, `getExercise`
- [ ] Accessibility
- [ ] Responsive: phone and tablet
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_LIBRARY_TITLE | Exercise library | heading |
| TRAINER_LIBRARY_COLUMN_EXERCISE | Exercise | column |
| TRAINER_LIBRARY_COLUMN_BODY_PART | Body part | column |
| TRAINER_LIBRARY_COLUMN_TYPE | Type | column |
| TRAINER_LIBRARY_COLUMN_TRACKING | Tracking | column |
| TRAINER_LIBRARY_COLUMN_DEFAULT_TARGET | Default target | column |
| TRAINER_LIBRARY_COLUMN_EQUIPMENT | Equipment | column |
| TRAINER_LIBRARY_COLUMN_SHOWN | Shown to patients | column |
| TRAINER_LIBRARY_COLUMN_ADDED_BY | Added by | column |
| TRAINER_LIBRARY_SHOWN_YES | Yes | cell |
| TRAINER_LIBRARY_SHOWN_NO | No | cell |
| TRAINER_LIBRARY_SEARCH_PLACEHOLDER | Search exercises... | search |
| TRAINER_LIBRARY_FILTER_BODY_PART | Body part | filter |
| TRAINER_LIBRARY_FILTER_TYPE | Type | filter |
| TRAINER_LIBRARY_FILTER_TRACKING | Tracking | filter |
| TRAINER_LIBRARY_FILTER_INCLUDE_INACTIVE | Include inactive | toggle |
| TRAINER_LIBRARY_INACTIVE_BADGE | Inactive | badge |
| TRAINER_LIBRARY_VIEW_BUTTON | View | row action |
| TRAINER_LIBRARY_VIEW_TITLE | {exercise} | panel title |
| TRAINER_LIBRARY_DESCRIPTION_LABEL | Description | panel |
| TRAINER_LIBRARY_DESCRIPTION_EMPTY | No description added. | panel |
| TRAINER_LIBRARY_DEMO_LINK | Watch demo | panel link |
| TRAINER_LIBRARY_DEMO_EMPTY | No demo video. | panel |
| TRAINER_LIBRARY_NEW_BUTTON | + New exercise | button (action in TRN-013) |
| TRAINER_LIBRARY_EMPTY | No exercises in the library yet. | empty |
| TRAINER_LIBRARY_NO_MATCH | No exercises match your search. | empty |
| TRAINER_LIBRARY_ERROR | We couldn't load the exercise library. | error |
| TRAINER_TRACKING_SETS_REPS | Sets × reps | tracking name (owned here) |
| TRAINER_TRACKING_SETS_REPS_WEIGHT | Sets × reps + weight | tracking name |
| TRAINER_TRACKING_REPS_ONLY | Reps only | tracking name |
| TRAINER_TRACKING_DURATION | Duration | tracking name |
| TRAINER_TARGET_SETS_REPS | {sets} sets × {reps} reps | target format |
| TRAINER_TARGET_SETS_REPS_WEIGHT | {sets} sets × {reps} reps · {weight} kg | target format |
| TRAINER_TARGET_REPS | {reps} reps | target format |
| TRAINER_TARGET_DURATION | {minutes} min | target format |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-012-01 | E2E | P0 | 30 exercises | Open library | Eight columns shown | AC-1 |
| TC-TRN-012-02 | Unit | P1 | One exercise per tracking type | Format default target | "3 sets × 12 reps"; "3 sets × 12 reps · 5 kg"; "15 reps"; "30 min" | AC-2 |
| TC-TRN-012-03 | E2E | P1 | "Bulgarian Split Squat" exists | Search "split", "ZZZ" | Found; "No exercises match your search." | AC-3 |
| TC-TRN-012-04 | E2E | P1 | Mixed data | Filter body part Legs + tracking Duration | Only matching; Clear filters restores | AC-4 |
| TC-TRN-012-05 | Component | P0 | Demo URLs `https://video.test/a`, `javascript:alert(1)` | Open View | First is link with new tab and rel; second is plain text | AC-5 |
| TC-TRN-012-06 | E2E | P1 | One archived exercise | Toggle Include inactive | Appears with Inactive badge; hidden by default | AC-6 |
| TC-TRN-012-07 | Authz | P0 | Exercise by Admin | PATCH/DELETE as trainer | 403; no edit controls in UI | AC-7 |
| TC-TRN-012-08 | Component | P2 | Empty library | Render | "No exercises in the library yet." | AC-8 |
| TC-TRN-012-09 | E2E | P1 | 375 / 768 viewports | Open and view | Cards, sheet, full-screen panel | AC-9 |
| TC-TRN-012-10 | A11y | P2 | Keyboard | Open panel with Enter, Esc | Focus trapped and restored | AC-5 |
| TC-TRN-012-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: `/exercise-library` (needs `exercise_library.view`): the eight columns, default target by tracking, search by name (debounced, done by the ERP), filters Body part, Type and Tracking (done by the ERP), Clear filters, Include inactive (off by default, Inactive badge), View panel with image, details, description and a Watch demo link only for http/https (new tab, `noopener noreferrer`; any other text stays plain), empty and no-match texts, cards on a phone. Read only. Deviation: the Status filter is a switch; the panel is a dialog, not full screen on a phone. The tracking labels and target formats are the portal's own labels. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

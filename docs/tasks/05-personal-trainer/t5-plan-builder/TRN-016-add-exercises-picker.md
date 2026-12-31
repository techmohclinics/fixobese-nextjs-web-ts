# TRN-016 — Add exercises picker

| Field | Value |
| ----- | ----- |
| Epic | T5 Plan builder |
| Portal | Personal trainer |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | TRN-015, TRN-012, TRN-013 |
| FRD reference | Gym_Trainer.txt 5.3 |

**Description** — "+ Add exercise" on a workout day opens a picker that searches the library by name, body part or type and allows picking several exercises at once. Only active exercises can be added. "+ New exercise" opens TRN-013 inline.

**Scope** — In: dialog, search, multi-select, limit awareness, new exercise inline. Out: row fields (TRN-017).

**Acceptance criteria**
- AC-1 Search matches name, body part or type, partial and case-insensitive, 300 ms debounce.
- AC-2 Multi-select with tick boxes; the button shows "Add {count} exercises" ("Add 1 exercise"), disabled with 0 selected.
- AC-3 Only active exercises appear; archived/inactive are never listed even if searched by exact name.
- AC-4 Exercises already on that day are shown with an "Already added" marker and are disabled to prevent duplicates (ASSUMPTION - FRD silent; confirm with BA).
- AC-5 If selecting would exceed 15 on the day, the extra selections are blocked and "A day can have at most 15 exercises." shows ("You can add {remaining} more" hint).
- AC-6 Added rows are appended in selection order, pre-filled by TRN-017.
- AC-7 "+ New exercise" opens the TRN-013 form; after save the exercise is selected in the picker.
- AC-8 No result: "No exercises match your search." with the "+ New exercise" action.
- AC-9 Phone: full-screen picker with sticky action bar; tablet: dialog; both with focus trap.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: library read permitted
- [ ] Audit: N/A (plan save audited)
- [ ] Notifications: N/A
- [ ] API adapter: `listExercises(active=true)`
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_PICKER_ADD_BUTTON | + Add exercise | day button |
| TRAINER_PICKER_TITLE | Add exercises | dialog |
| TRAINER_PICKER_SEARCH_PLACEHOLDER | Search by name, body part or type | search |
| TRAINER_PICKER_CONFIRM | Add {count} exercises | button |
| TRAINER_PICKER_CONFIRM_ONE | Add 1 exercise | button |
| TRAINER_PICKER_ALREADY_ADDED | Already added | marker |
| TRAINER_PICKER_REMAINING_HINT | You can add {remaining} more to this day. | hint |
| TRAINER_PICKER_NEW_BUTTON | + New exercise | button |
| TRAINER_PICKER_EMPTY | No exercises match your search. | empty |
| TRAINER_PICKER_SELECT_ARIA | Select {exercise} | checkbox |
| existing: TRAINER_BUILDER_DAY_MAX_ERROR (TRN-015) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-016-01 | E2E | P0 | Library has Squat (Legs), Lunge (Legs), Plank (Core) | Search "legs", "plank", "cardio" | Squat+Lunge; Plank; none | AC-1, AC-8 |
| TC-TRN-016-02 | E2E | P0 | Same | Tick Squat and Lunge, confirm | Button "Add 2 exercises"; both rows appended in order | AC-2, AC-6 |
| TC-TRN-016-03 | Component | P1 | No selection | Render | Button disabled | AC-2 |
| TC-TRN-016-04 | API | P0 | "Old Press" inactive | Search "Old Press"; POST row with its id | Not listed; API rejects with inactive error | AC-3 |
| TC-TRN-016-05 | Component | P2 | Squat already on day | Open picker | "Already added", disabled | AC-4 |
| TC-TRN-016-06 | Unit | P0 | Day has 14 exercises | Select 2 | Second blocked; "A day can have at most 15 exercises."; hint "1 more" | AC-5 |
| TC-TRN-016-07 | E2E | P1 | No match | Search "zzz"; click + New exercise; save | Exercise selected in picker | AC-7, AC-8 |
| TC-TRN-016-08 | E2E | P1 | 375 / 768 viewports | Use picker | Full screen / dialog; sticky action | AC-9 |
| TC-TRN-016-09 | A11y | P2 | Keyboard | Space to tick; Esc | Works; focus returns to "+ Add exercise" | AC-9 |
| TC-TRN-016-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: Add exercise opens a dialog with a 300 ms debounced search over name, body part and type, multi-select, active exercises only, 'Already added' for ones on the day, and the 15-per-day limit. Not built: '+ New exercise' (TRN-013 not built). Checked with unit, route and component tests only; not checked in a browser or against the real ERP.
- Update (2026-12-24): '+ New exercise' now opens the new-exercise form from the picker (TRN-013) and adds the saved exercise to the day.

# DIE-021 — Add food item

| Field | Value |
| ----- | ----- |
| Epic | D5 Diet plans |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | IN PROGRESS |
| Blocked by | none |
| Depends on | DIE-020, DIE-025 |
| FRD reference | Dietitian.txt 8.4; m3.txt 1, 13 |

**ERP guide v2 (2026-12-15)** — `portal.foods.search`, `portal.foods.food` and `portal.diet_plans.portion` (rate limit 120/min) give foods and the calories and macros of a quantity.

**Description** — Add, edit, remove and reorder food items in a meal using the Bon Happetee nutrition API. Calories and macros are computed for the chosen quantity and measure and shown read-only so planned and logged values match.

**Acceptance criteria**
- AC-1 Given the Food search box, Then results load after at least 2 characters (1 character shows no search), debounced, same results as the patient app; mandatory.
- AC-2 Given the Quantity, Then it is mandatory, greater than 0, up to 2 decimals: 1, 1.5, 0.01 and 99.99 accepted; 0, -1, 0.001, 1.555 and text rejected with "Quantity must be more than 0, with up to 2 decimals."
- AC-3 Given the Measure, Then it lists the food's measures from the API (for example katori (150 g), plate, piece, cup), is mandatory, and has no default invalid selection ("Choose a measure." if missing).
- AC-4 Given food, quantity and measure are chosen, Then Cal, protein, carbs, fat and fibre are shown read-only (not editable) and recalculated when quantity or measure changes; values are saved with the item and unaffected by later API changes.
- AC-5 Given the optional Note, Then max 100 characters (100 accepted, 101 rejected with "Note can be at most 100 characters.") and it is shown to the patient under the item (for example "without sugar").
- AC-6 Given a meal, Then it holds up to 15 items; the Add button is disabled at 15 with "A meal can have at most 15 items." and a 16th item cannot be saved via API either.
- AC-7 Given an item, Then the remove (x) control removes the item and its values leave the totals immediately, and a drag handle (with keyboard alternative: move up / move down buttons) reorders items within the meal; order is saved.
- AC-8 Given the same food added twice (for example Roti at breakfast twice with different quantities), Then both rows are kept (no uniqueness rule in FRD; flagged for BA).
- AC-9 Given the nutrition API is unavailable, Then the search shows "Food search isn't available right now. Please try again in a moment." with Try again, and existing items stay editable and savable (planned values were saved with them).
- AC-10 Given no results, Then "No foods found for {query}." is shown.
- AC-11 Given the API returns slowly, Then only the latest query's result is displayed (stale responses ignored); loading indicator shown.
- AC-12 Given a quantity change on an existing item, Then values recompute from the API; if the API is down the item keeps its last saved values and edit of quantity is blocked with the outage message.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: consult gate and care-team scope on save
- [ ] Audit: via draft save/publish
- [ ] Notifications: N/A
- [ ] API adapter: Bon Happetee `searchFoods`, `getMeasures`, `calculateNutrition` (DIE-025)
- [ ] Accessibility: combobox with results listbox, drag handle keyboard alternative, live region for result count
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PLAN_ADD_FOOD_BUTTON | Add food | Button |
| DIET_PLAN_ADD_FOOD_TITLE | Add food to {meal} | Dialog/panel title |
| DIET_PLAN_FOOD_LABEL | Food | Field |
| DIET_PLAN_FOOD_PLACEHOLDER | Search foods (at least 2 characters) | Placeholder |
| DIET_PLAN_FOOD_REQUIRED_ERROR | Choose a food. | Validation |
| DIET_PLAN_FOOD_NO_RESULTS | No foods found for {query}. | Empty results |
| DIET_PLAN_FOOD_SEARCH_UNAVAILABLE | Food search isn't available right now. Please try again in a moment. | Outage |
| DIET_PLAN_FOOD_SEARCHING_ARIA | Searching foods | Loading status |
| DIET_PLAN_QUANTITY_LABEL | Quantity | Field |
| DIET_PLAN_QUANTITY_ERROR | Quantity must be more than 0, with up to 2 decimals. | Validation |
| DIET_PLAN_MEASURE_LABEL | Measure | Field |
| DIET_PLAN_MEASURE_REQUIRED_ERROR | Choose a measure. | Validation |
| DIET_PLAN_NUTRITION_CAL_LABEL | Cal | Read-only value |
| DIET_PLAN_NUTRITION_PROTEIN_LABEL | Protein | Read-only value |
| DIET_PLAN_NUTRITION_CARBS_LABEL | Carbs | Read-only value |
| DIET_PLAN_NUTRITION_FAT_LABEL | Fat | Read-only value |
| DIET_PLAN_NUTRITION_FIBRE_LABEL | Fibre | Read-only value |
| DIET_PLAN_NOTE_LABEL | Note (optional) | Field |
| DIET_PLAN_NOTE_PLACEHOLDER | e.g. without sugar | Placeholder |
| DIET_PLAN_NOTE_TOO_LONG_ERROR | Note can be at most 100 characters. | Validation |
| DIET_PLAN_MEAL_FULL_ERROR | A meal can have at most 15 items. | Limit |
| DIET_PLAN_ITEM_REMOVE_ARIA | Remove {food} | Remove button |
| DIET_PLAN_ITEM_DRAG_ARIA | Reorder {food} | Drag handle |
| DIET_PLAN_ITEM_MOVE_UP_ARIA | Move {food} up | Keyboard reorder |
| DIET_PLAN_ITEM_MOVE_DOWN_ARIA | Move {food} down | Keyboard reorder |
| DIET_PLAN_ITEM_SUMMARY | {food} · {quantity} {measure} · {calories} Cal | Item row |
| existing: COMMON_BUTTON_SAVE, COMMON_BUTTON_CANCEL, COMMON_BUTTON_TRY_AGAIN | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-021-01 | Component | P0 | Mock API | Type "p" then "po" | No request at 1 char; results at 2 | AC-1 |
| TC-DIE-021-02 | Unit | P0 | Quantity | 1, 1.5, 0.01, 99.99; 0, -1, 0.001, 1.555, "abc" | First four accepted; others show exact error | AC-2 |
| TC-DIE-021-03 | Component | P1 | Poha selected | Open Measure | Measures from API; none selected -> "Choose a measure." | AC-3 |
| TC-DIE-021-04 | E2E | P0 | Poha, qty 1.5, katori | Choose | Cal/protein/carbs/fat/fibre shown read-only; change quantity to 2 -> values update; inputs not editable | AC-4 |
| TC-DIE-021-05 | Unit | P1 | Note lengths 0, 100, 101 | Validate | OK, OK, error exact | AC-5 |
| TC-DIE-021-06 | E2E | P0 | Meal with 14 items | Add 15th; try 16th (UI and API) | 15th ok; Add disabled + message; API rejects 16th | AC-6 |
| TC-DIE-021-07 | E2E | P1 | 3 items | Remove middle; reorder first to last by drag and by keyboard buttons | Totals update; order saved after reload | AC-7 |
| TC-DIE-021-08 | Component | P2 | — | Add Roti twice (1 and 2 piece) | Two rows | AC-8 |
| TC-DIE-021-09 | E2E | P0 | API returns 503 | Search | Outage message with Try again; saved items still savable | AC-9 |
| TC-DIE-021-10 | Component | P2 | Query "zzzz" | Search | "No foods found for zzzz." | AC-10 |
| TC-DIE-021-11 | Component | P1 | Slow first query, fast second | Type "po" then "pot" | Only "pot" results displayed | AC-11 |
| TC-DIE-021-12 | E2E | P1 | Existing item; API down | Edit quantity | Blocked with outage message; saved values intact | AC-12 |
| TC-DIE-021-13 | A11y | P2 | — | Keyboard-only add and reorder | Fully operable; results announced | AC-7 |
| TC-DIE-021-14 | Authz | P0 | No-consult patient | POST item | Rejected | AC-6 |
| TC-DIE-021-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24, step 2: the builder)
- Add food built: search (two letters or more, 300 ms), pick a food, choose a measure and a quantity (more than 0, up to 1000, two decimals), a note of up to 100 characters, and the Cal and macros worked out by the ERP before adding; Change and Remove on every food; at most 15 foods a meal. Only the provider's foods (the ERP does not accept custom foods). Tests TC-DIE-021-10, 20 to 22, 30, 31. Not checked in a browser or against the real ERP.

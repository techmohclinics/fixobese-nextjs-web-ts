# ADM-129 — Food log tab: meal sections and logged items

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP nutrition tasks C15 to C22 (food log, diet plan and targets endpoints are not in the guide; no endpoint name yet) |
| Depends on | ADM-128, ADM-133, FND-013 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 10.2, 9.2, 9.4 |

**ERP guide v2 (2026-12-15)** — `portal.food_log.day` returns the meals and items; `portal.food_log.photo` gives a short-lived link for a logged photo.

**Description** — Below the totals, one section per meal slot (the seven default slots Early morning, Breakfast, Mid morning, Lunch, Evening, Dinner, Bedtime, from the Meal slots setting, ADM-137), each titled with '<eaten> of <target> Cal'. Each logged item shows Food (name and portion, for example '1 katori (150 g)'), Calories with P / C / F / Fibre on hover, How it was logged (Diet plan, Search, Photo scan, Saved meal, Custom food or Copied; items from the plan are tagged 'From plan'; search and photo items use the food name from the nutrition API (Bon Happetee)), Logged at (time the item was added or last edited), the meal photo thumbnail for photo scans (only when the setting 'Keep meal photos' is on, ADM-138) and the 'Low match' tag when the patient accepted a low-confidence item. Read-only: there are no edit, move, copy or delete actions for staff. Meal target = daily calories x the slot's share, rounded to the whole Cal (for example 1,800 x 18 % = 324), unless the dietitian overrode it (see ADM-133 for the maths). Past entries keep the values saved when logged; staff never see recalculated values.

**Scope** — In: meal sections, item rows, log-source tags, photo thumbnail, low-match tag, per-day empty state. Out: day header (ADM-128), week summary (ADM-130), custom foods list (ADM-132).

**Acceptance criteria**
- AC-1 Given a day with logs, Then one section per slot that is 'Shown in Today' appears in slot order, each titled '<eaten> of <target> Cal' with the eaten value summed from the stored items.
- AC-2 Given an item, Then it shows the food name, the portion '1 katori (150 g)', Cal, and on hover P / C / F / Fibre values in grams with one decimal.
- AC-3 Given an item logged from the diet plan, Then it is tagged 'From plan'; other items show their source: Search, Photo scan, Saved meal, Custom food or Copied.
- AC-4 Given a photo-scan item and 'Keep meal photos' on, Then the thumbnail is shown and opens the full photo in the shared viewer; given the setting is off or no photo exists, Then no thumbnail is drawn.
- AC-5 Given a photo item accepted below the low-match threshold, Then the tag 'Low match' is shown.
- AC-6 Given the day has no items, Then 'No food logged on <date>.' is shown (date formatted DD MMM YYYY) instead of empty sections.
- AC-7 Given the view, Then there are no controls to edit, move, copy or delete an item, and the server refuses any such call from a staff token (403).
- AC-8 Given item text from the API or the patient (names, custom food names), Then it is rendered as escaped plain text.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_FOODLOG_MEAL_TITLE | {meal} | Section heading |
| ADMIN_FOODLOG_MEAL_PROGRESS_LABEL | {eaten} of {target} Cal | Section subtitle |
| ADMIN_FOODLOG_ITEM_PORTION_LABEL | {quantity} {measure} ({grams} g) | Item |
| ADMIN_FOODLOG_ITEM_CAL_LABEL | {cal} Cal | Item |
| ADMIN_FOODLOG_ITEM_MACROS_TOOLTIP | P {protein} g · C {carbs} g · F {fat} g · Fibre {fibre} g | Hover |
| ADMIN_FOODLOG_FROM_PLAN_BADGE | From plan | Badge |
| ADMIN_FOODLOG_SOURCE_SEARCH_BADGE | Search | Badge |
| ADMIN_FOODLOG_SOURCE_PHOTO_BADGE | Photo scan | Badge |
| ADMIN_FOODLOG_SOURCE_SAVED_BADGE | Saved meal | Badge |
| ADMIN_FOODLOG_SOURCE_CUSTOM_BADGE | Custom food | Badge |
| ADMIN_FOODLOG_SOURCE_COPIED_BADGE | Copied | Badge |
| ADMIN_FOODLOG_LOW_MATCH_BADGE | Low match | Badge |
| ADMIN_FOODLOG_LOGGED_AT_LABEL | Logged at {time} | Item |
| ADMIN_FOODLOG_PHOTO_ARIA | Meal photo of {food} | Thumbnail |
| ADMIN_FOODLOG_DAY_EMPTY | No food logged on {date}. | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-129-01 | Component | P1 | Stub with 7 slots and items | Open day | Sections in order with sums | AC-1 |
| TC-ADM-129-02 | Component | P1 | Item with macros | Render and hover | Portion text and macro tooltip | AC-2 |
| TC-ADM-129-03 | Component | P1 | One item per source | Render | Correct tag each; 'From plan' for plan items | AC-3 |
| TC-ADM-129-04 | Component | P1 | Photo item; setting on/off | Render both | Thumbnail only when on and present | AC-4 |
| TC-ADM-129-05 | Component | P2 | Low-confidence item | Render | 'Low match' | AC-5 |
| TC-ADM-129-06 | Component | P1 | Empty day | Open | 'No food logged on 05 Dec 2026.' | AC-6 |
| TC-ADM-129-07 | Authz | P0 | Staff token | Call item edit/delete endpoints | 403; UI has no controls | AC-7 |
| TC-ADM-129-08 | Component | P1 | Item name '<b>x</b>' | Render | Escaped text | AC-8 |
| TC-ADM-129-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Meal sections are drawn on the same tab from the `meals` of `food_log.day`: meal name, eaten / target kcal, items with quantity, measure and 'N Cal', an empty-meal line and a 'No food logged on <date>' state. Not done: photo thumbnails (`food_log.photo`) and the logged-via / low-match markers, which need ADM-133 and a decision on how to show them. Not checked in a browser.

**Progress notes (2026-12-16, guide v3)** — `food_log.day` is `StaffDay`: the plan version in force is mapped as `dietPlan` (opening it uses `portal.diet_plans.version`, not built). TC-ADM-129-20.

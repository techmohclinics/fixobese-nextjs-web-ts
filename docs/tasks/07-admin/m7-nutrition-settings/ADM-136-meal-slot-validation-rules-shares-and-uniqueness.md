# ADM-136 — Meal slot validation rules (shares and uniqueness)

| Field | Value |
| ----- | ----- |
| Epic | Nutrition settings (meal slots and photo scan) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (pure logic and unit tests) |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | none (pure logic) |
| Depends on | none |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 13.3 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Dependency-free validator `validateMealSlots(slots)` returning codes: Meal name mandatory and unique (case-insensitive); Default time valid (HH:MM, 12-hour display is a UI matter); Share of daily calories a number 0 to 100 and the shares of ACTIVE slots ('Shown in Today' on) add up to exactly 100 %; Order is a unique positive integer. Defaults to test against (FRD 13.3, proposed defaults): Early morning 6:30 AM 5 %; Breakfast 8:30 AM 20 %; Mid morning 11:00 AM 10 %; Lunch 1:30 PM 25 %; Evening 5:00 PM 10 %; Dinner 8:00 PM 25 %; Bedtime 10:00 PM 5 % = 100 %. Note the FRD example elsewhere uses 'Breakfast 8:00 AM' and a meal share of 18 % (1,800 x 18 % = 324) which differ from these defaults: Open question 25 which are the real defaults? The FRD says 'All seven slots are shown on the app's Today screen' while also giving a 'Shown in Today' switch: Open question 26 can a slot be hidden, and do hidden slots count towards the 100 %? Proposed: only slots with 'Shown in Today' on count.

**Scope** — In: validator, decimal-sum tolerance, defaults fixture, unit tests. Out: UI, persistence.

**Acceptance criteria**
- AC-1 Given the seven default slots, Then validation passes (shares total 100).
- AC-2 Given shares totalling 99 or 101 (including 100.00001 from decimals), Then SHARES_NOT_100 is returned with the actual total; a total of exactly 100 passes with decimals handled without float error.
- AC-3 Given an empty or duplicate meal name (case-insensitive), Then MEAL_NAME_REQUIRED or MEAL_NAME_DUPLICATE is returned for that row.
- AC-4 Given an invalid time (for example 25:00) or an empty one, Then TIME_INVALID or TIME_REQUIRED is returned.
- AC-5 Given a negative share or a share above 100, Then SHARE_INVALID is returned; given a duplicate or non-positive order, Then ORDER_INVALID is returned.
- AC-6 Given a slot switched off from 'Shown in Today', Then it is excluded from the 100 % sum (per Open question 26 default) and the rule is covered by a test that can be flipped when the BA answers.

**Checklist** — [ ] Dev  [ ] Labels (none, returns codes)  [ ] Authorization (n/a)  [ ] Audit (n/a)  [ ] Notifications (n/a)  [ ] API adapter (n/a)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs (rule table)

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-136-01 | Unit | P0 | Seven defaults | Validate | No errors | AC-1 |
| TC-ADM-136-02 | Unit | P0 | 99, 101, 100.00001, 33.3+33.3+33.4 | Validate | Errors with totals; exact 100 passes | AC-2 |
| TC-ADM-136-03 | Unit | P1 | Names | '', 'Lunch'/'lunch' | Required; duplicate | AC-3 |
| TC-ADM-136-04 | Unit | P1 | Times | '25:00', '' | Invalid; required | AC-4 |
| TC-ADM-136-05 | Unit | P1 | Share/order | -1, 101; order 1,1 and 0 | SHARE_INVALID; ORDER_INVALID | AC-5 |
| TC-ADM-136-06 | Unit | P1 | One slot off | Validate with 95 on-slots + 5 off | Fails unless on-slots total 100 | AC-6 |
| TC-ADM-136-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

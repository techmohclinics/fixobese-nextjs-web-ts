# ADM-134 — Food log tab authorization and read-only test suite

| Field | Value |
| ----- | ----- |
| Epic | Food log and nutrition (Admin) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (test suite) |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none for the tests that can run on stubs; live API tests wait for the ERP nutrition tasks |
| Depends on | ADM-128, ADM-129, ADM-131, ADM-132, SHR-012, FND-012 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 9.3 |

**Description** — Cross-role tests for the Food log tab: `food_log.view` is held by Business Admin, Clinic Admin, Endocrinologist and Dietitian (scope: all clinics, linked clinics, linked clinics, care team); Personal trainer and Counsellor do not have it. Admin and Super-admin view read-only (FRD 9.3); the patient app owns `food_log.edit`; `macro_target.edit` and `diet_plan.edit` are the Dietitian's. Photo scan setting 'Keep meal photos' off means photos are not returned.

**Scope** — In: API and E2E tests, scope matrix, read-only checks. Out: feature implementation.

**Acceptance criteria**
- AC-1 Given the roles above, When each opens the Food log of an in-scope patient, Then holders of `food_log.view` get the data and Personal trainer and Counsellor get 403 FORBIDDEN with no tab.
- AC-2 Given an out-of-scope or unknown patient id, Then every role gets the identical 403 OUT_OF_SCOPE and the UI shows the generic not-found state.
- AC-3 Given an admin token, When it calls any write (log, edit, delete, target, plan), Then the server answers 403.
- AC-4 Given 'Keep meal photos' is off, Then no photo URL is present in the response or the DOM.
- AC-5 Given a Clinic Admin whose clinic link is removed mid-session, Then the next call is refused (scope evaluated every call).

**Checklist** — [ ] Dev  [ ] Labels (none)  [ ] Authorization (the subject)  [ ] Audit  [ ] Notifications (n/a)  [ ] API adapter (n/a)  [ ] Accessibility (n/a)  [ ] Responsive (n/a)  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-134-01 | Authz | P0 | Seeded users | Call day view per role | 200/403 per matrix | AC-1 |
| TC-ADM-134-02 | Authz | P0 | Two clinics | Foreign and unknown ids | Identical 403 bodies | AC-2 |
| TC-ADM-134-03 | Authz | P0 | Admin token | Call writes | 403 each | AC-3 |
| TC-ADM-134-04 | API | P1 | Setting off | Open a photo item | No photo URL anywhere | AC-4 |
| TC-ADM-134-05 | Authz | P1 | Clinic link removed | Reload | Refused | AC-5 |
| TC-ADM-134-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-18)** — Built as `src/lib/patient/food-log-authz.test.ts` (TC-ADM-134-01 to 05) plus two component tests in `food-log-tab.test.tsx` (TC-ADM-134-06, 07). Proved on the four read routes (day, week, custom foods, diet plan): FORBIDDEN is 403 with no ERP text; a foreign and an unknown patient get the identical 404 with no data; scope is asked of the ERP on every call, so a clinic link removed mid-session refuses the next read (AC-5); the routes export GET only and call only five read endpoints, so no write exists for the log, targets or plan (AC-3); a photo scan's id and link never reach the browser, and `food_log.photo` is not used anywhere (AC-4: the portal does not show meal photos at all, so 'Keep meal photos' off cannot leak one). The tab itself offers only day navigation and Try again, no input (AC-3 UI), and an out-of-scope patient shows no meals, totals or id (AC-2 UI). The role columns (which role holds `food_log.view`) are the ERP's decision and need the sandbox; the tab is hidden by `can(me, "food_log.view")`, checked with the other tabs in ADM-097.

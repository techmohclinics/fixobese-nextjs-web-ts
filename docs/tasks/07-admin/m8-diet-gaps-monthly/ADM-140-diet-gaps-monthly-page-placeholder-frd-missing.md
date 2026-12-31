# ADM-140 — Diet gaps monthly page (placeholder, FRD missing)

| Field | Value |
| ----- | ----- |
| Epic | Diet gaps monthly view |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Task (placeholder, awaiting specification) |
| Priority | P3 |
| Initial status | BACKLOG |
| Blocked by | BA: no FRD section describes the 'Diet gaps monthly' page (Open question 29); ERP: nothing documented |
| Depends on | FND-006, FND-012, DIE-002 |
| FRD reference | Not described in FRD_Fixobese_Admin_Medicines_Dose_Titration or FRD_Fixobese_Admin_Records_Food. Only evidence: the Figma Admin sidebar (src/nav/admin.ts, item 'Diet gaps' under Patients, route /diet-gaps) and DIE-002 (the Dietitian task lists 'counsellor diet-gaps view' as out of the Dietitian portal). Related FRD wording: Food FRD 15 (optional alert when a patient has not logged food for 3 days). |

**Description** — The sidebar item 'Diet gaps monthly' exists in the Figma Admin sidebar and the nav (labelled 'Diet gaps'), but no requirement was found in the two FRDs assigned to this task list (nor a monthly view of days without food logs). This is a placeholder so the route is not forgotten. It must NOT be built until the BA supplies: what a 'gap' is (days with no food logged? days outside 90 to 110 % of target? missing meals?), who uses it (Counsellor, Admin), the month picker behaviour, columns, filters, export and the data source (the ERP has no nutrition endpoints; C15 to C22). Open questions 29 and 30. The route today shows the standard placeholder of the portal shell.

**Scope** — In: route, capability gating and the placeholder state until the BA specification exists. Out: everything else (no business rules are invented).

**Acceptance criteria**
- AC-1 Given the route /diet-gaps, When a user without the capability that will be chosen (Open question 30; proposed `food_log.view`) opens it, Then they are redirected to Today and the sidebar item is not drawn.
- AC-2 Given a user with the capability opens the route before the specification exists, Then the shell's 'coming soon' placeholder (FND-006) is shown and no data call is made.
- AC-3 Given the BA specification arrives, Then this task is replaced by real tasks (list, filters, month navigation, adapters) and its status becomes CANCELLED.
- AC-4 Given the page title, Then it uses the label 'Diet gaps monthly' (Figma wording) and not a hard-coded string.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_DIETGAPS_TITLE | Diet gaps monthly | Page title |
| ADMIN_DIETGAPS_PLACEHOLDER | This page is coming soon. | Placeholder body (proposed; reuse the shell's key if one exists) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-140-01 | Authz | P1 | User without the capability | Open /diet-gaps | Redirect; no menu item | AC-1 |
| TC-ADM-140-02 | Component | P2 | User with capability | Open route | Placeholder; no network request | AC-2 |
| TC-ADM-140-03 | Manual | P3 | BA specification received | Review this task | Task cancelled and replaced | AC-3 |
| TC-ADM-140-04 | Component | P2 | Page open | Inspect text | Title from label key | AC-4 |
| TC-ADM-140-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

## Update (2026-12-30, built)
- Built from guide v6 (decision 0134): `/diet-gaps` shows the Active patients without a dietitian consult over 30 days with the 30-day panel (`portal.diet_tracking.gaps`, `gaps_review`, `diet_gaps.view`); it reuses the Diet tracking screen without the period switch and the Adjust plan link. Tests TC-DIE-004-20, 21, TC-DIE-009-14. The FRD for this page is still missing, so the layout follows Diet tracking. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

# ADM-033 — Wellbeing history (last ten logs)

| Field | Value |
| ----- | ----- |
| Epic | A7 Patient details: Profile & settings tab |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP C23/C26/C27 (wellbeing logs and flags) and B33: nothing to call yet; capability `wellbeing.view` |
| Depends on | ADM-029, SHR-006 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 2.4 Wellbeing History, 7.2 Wellbeing |

**ERP guide v2 (2026-12-15)** — `portal.wellbeing.history` returns the last ten logs (capability `wellbeing.view`).

**Description** — Card on the Profile & settings tab: the patient's last ten wellbeing logs, newest first, columns Date, Mood (icon and label: Very good, Good, Okay, Bad, Very bad), Hunger (Increased or Decreased), Side effects (selected side effects and any text typed under Other, comma-separated; '—' when none). Empty state 'Nothing logged yet.' Admin / Super-admin see all in scope (capability `wellbeing.view`); consultants see assigned patients. The Endocrinologist's Wellbeing flags and the Overview 'Wellbeing (last 3)' card (SHR-006) read the same logs. Reference only: the daily log rules (mood and hunger mandatory, one log per day, edits for today and two previous days, 'Very bad' mood or a red-flag side effect raises a flag) are patient-app and ERP rules and are not built in this portal. Open question: whether the side-effects master (Admin can add new side effects, FRD 7.2) needs an admin screen; no screen is specified for it in the Admin nav (see ADM-0xx of the other FRDs for masters).

**Scope** — In: table, mood icons, empty state, errors. Out: Flags handling (END), master of side effects.

**Acceptance criteria**
- AC-1 Given logs exist, When the card renders, Then at most ten rows are shown newest first with Date, Mood, Hunger and Side effects columns.
- AC-2 Given a mood value, When rendered, Then the label is one of Very good, Good, Okay, Bad, Very bad with its icon and an accessible text name.
- AC-3 Given side effects with 'Other' text, When rendered, Then they are comma-separated with the typed text; none shows '—'.
- AC-4 Given no logs, When rendered, Then the card shows 'Nothing logged yet.'
- AC-5 Given the user lacks `wellbeing.view` or the patient is out of scope, When requested, Then no data is returned (403) and the card is not drawn.
- AC-6 Given the request fails, When rendered, Then a retry error is shown for the card only.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_WELLBEING_TITLE | Wellbeing history | Card title |
| ADMIN_WELLBEING_COLUMN_DATE | Date | Column |
| ADMIN_WELLBEING_COLUMN_MOOD | Mood | Column |
| ADMIN_WELLBEING_COLUMN_HUNGER | Hunger | Column |
| ADMIN_WELLBEING_COLUMN_SIDE_EFFECTS | Side effects | Column |
| ADMIN_WELLBEING_MOOD_VERY_GOOD | Very good | Mood |
| ADMIN_WELLBEING_MOOD_GOOD | Good | Mood |
| ADMIN_WELLBEING_MOOD_OKAY | Okay | Mood |
| ADMIN_WELLBEING_MOOD_BAD | Bad | Mood |
| ADMIN_WELLBEING_MOOD_VERY_BAD | Very bad | Mood |
| ADMIN_WELLBEING_HUNGER_INCREASED | Increased | Hunger |
| ADMIN_WELLBEING_HUNGER_DECREASED | Decreased | Hunger |
| ADMIN_WELLBEING_EMPTY | Nothing logged yet. | Empty state |
| ADMIN_WELLBEING_LOAD_ERROR | We could not load wellbeing history. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-033-01 | API | P1 | 12 logs | Render | 10 newest first | AC-1 |
| TC-ADM-033-02 | Component | P2 | 5 mood values | Render | Labels and icon names | AC-2 |
| TC-ADM-033-03 | Component | P2 | Other text 'Chills' | Render | 'Nausea, Chills'; none '—' | AC-3 |
| TC-ADM-033-04 | Component | P2 | No logs | Render | 'Nothing logged yet.' | AC-4 |
| TC-ADM-033-05 | Authz | P0 | No wellbeing.view / other patient | Request | 403; card absent | AC-5 |
| TC-ADM-033-06 | Component | P2 | 500 | Render | Retry | AC-6 |
| TC-ADM-033-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — Wellbeing history card on Profile & settings, drawn only for users with `wellbeing.view`: the ERP's last ten logs, newest first, with Date, Mood (a hidden icon beside the text label), Hunger and Side effects (the ERP's joined text, '—' when none). 'Nothing logged yet.' when empty; own error with Try again. Route `/api/patients/<id>/wellbeing` (out of scope = 404, no capability = the ERP's 403). The daily-log rules and the side-effects master are not part of this portal. Not checked in a browser.

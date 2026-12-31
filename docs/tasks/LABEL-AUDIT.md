# UI-label audit report (HRD-011), 2026-12-17

Run with `npm run labels:audit` (add `--list` for the lists). `npm run labels:check` (catalogue sync and the hard-coded string scan) passes at the same time.

| Check | Result |
| --- | --- |
| Keys in `uiLabels.ts` and `ui-labels-en.json` | 2,090, identical in both files |
| Hard-coded user-visible strings in `src` (labels:check scan) | 0 |
| Keys used in code | 2,059 |
| Keys not used in code | 31 (listed below) |
| Banned words in values (Nutritionist, Gym coach, Gym trainer, SMS) | 0 (one value said "nutritionist" in lower case; now "dietitian") |
| Raw `.message` shown in a component | 0 |
| Keys used in code but missing from the catalogue | 0 (tsc fails on an unknown key) |

## Task-table keys that are not in the catalogue

The task documents list 3,207 keys in their label tables; 1,886 are not in the catalogue by that name.

| Task status | Keys in tables | Not in catalogue |
| --- | --- | --- |
| READY FOR REVIEW | 1,731 | 460 |
| TO DO, BACKLOG, WAITING EXTERNAL, IN PROGRESS | 916 | 894 |
| CANCELLED | 203 | 202 |
| No status row | 401 | 335 |

The unbuilt and cancelled ones are expected. The 460 for built tasks are names the task proposed and the build named differently (for example END-001 `ENDO_NAV_*`, ADM-021/022 `ADMIN_OASIS_*` field labels, END-012 `ENDO_PACKAGE_*`): the screens use the catalogue's own keys, and every key the code uses exists. They are not missing text. Decision for the tech lead: either accept the task tables as proposals (recommended), or update the tables to the built names.

## Not used by name in code (31)

- `META_DEFAULT_TITLE`
- `META_DEFAULT_DESCRIPTION`
- `COMMON_HOME_TITLE`
- `COMMON_HOME_DESCRIPTION`
- `COMMON_HOME_ERP_SETUP`
- `COMMON_HOME_ERP_CONNECTED`
- `COMMON_HOME_ERP_NOT_CONFIGURED`
- `COMMON_HOME_CONFIGURATION_HINT`
- `COMMON_BUTTON_SUBMIT`
- `COMMON_FIELD_EMAIL_LABEL`
- `COMMON_FIELD_EMAIL_PLACEHOLDER`
- `AUTH_SHOW_PASSWORD`
- `AUTH_HIDE_PASSWORD`
- `AUTH_VERIFICATION_REQUIRED`
- `COMMON_SORT_LAST_UPDATED`
- `SHELL_CLINICS_ARIA`
- `COMMON_SAVING_STATUS`
- `PATIENT_LIST_TABLE_ARIA`
- `PATIENT_LABS_SPARKLINE_ARIA`
- `CONSULT_JOIN_RECORD_ERROR`
- `ENDO_PRESCRIBE_UNKNOWN_FIELD_ERROR`
- `ENDO_MASTER_DUPLICATE_ERROR`
- `ENDO_MASTER_NONE_OPTION`
- `ADMIN_OASIS_REVIEW_SCORE_LABEL`
- `ADMIN_OASIS_REVIEW_SCORE_VALUE`
- `ADMIN_OASIS_REVIEW_NO_SCORE`
- `ADMIN_OASIS_SAVE_CONFLICT_ERROR`
- `ADMIN_PACKAGE_SAVED_TOAST`
- `ADMIN_BOOK_CLINIC_NOT_ASSIGNED_HELPER`
- `ADMIN_CALLBACKS_BOOK_SESSION_BUTTON`
- `ADMIN_RECORDS_LOAD_ERROR`

Proposed: remove the page-template keys (`META_*`, `COMMON_HOME_*`, `COMMON_FIELD_EMAIL_*`, `COMMON_BUTTON_SUBMIT`) after checking that the metadata files do not read them from the JSON; keep `ADMIN_CALLBACKS_BOOK_SESSION_BUTTON` (reserved for the Session dates hand-off, B30). Nothing was removed in this pass.

## Values shared by several keys

230 groups (for example "Cancel", "Save"). Identical words in different places are normal; merging is not proposed.

## Not done here

- AC-4 (FRD exact-message diff) and AC-7 (pseudo-localisation sweep in Playwright): need the FRD text list and a browser run. Not started.
- The report is for gate G11 of HRD-010.

## Update 2026-12-18

| Check | Result |
| --- | --- |
| Keys in `uiLabels.ts` and `ui-labels-en.json` | 2,237, identical in both files |
| Keys used in code / not used | 2,206 / 31 (the same 31 as above) |
| Hard-coded user-visible strings, banned words, raw `.message` | 0, 0, 0 |
| Task-table keys not in the catalogue | 1,771 of 3,207 (unbuilt and cancelled tasks make up most; the built-task names are the 460 above, decision still open) |

- Removed three keys the booking wizard no longer used (`ADMIN_BOOK_STEP4_HEADER`, `ADMIN_BOOK_TYPE_PLACEHOLDER`, `ADMIN_BOOK_TIME_LABEL`).
- New automated checks in `scripts/__tests__/label-audit.test.ts`: the FRD exact messages (account locked with the em dash, one-time code note with the middle dot, empty notifications, list footer, reset success) are character-exact (TC-HRD-011-04); no banned role name or SMS in any value (05); no component prints an error's own message (06); the scan reports file line and text for a literal "Save" (LBL).
- The Admin notification titles (ADM-048) are in the catalogue with the ERP's English text.
- Still open: the full FRD exact-message list (only the messages named in the task are pinned; the rest of the FRD text is not in the repo), AC-7 (pseudo-localisation sweep in a browser), and the decision on the 460 task-table names.

## Re-run 2026-12-28

`npm run labels:audit` on the current code, with `labels:check` also passing:

| Check | Result |
| --- | --- |
| Keys in the catalogue (both files identical) | 3,044 |
| Used in code | 3,002 |
| Not used in code | 42 (listed below) |
| Banned words in values | 0 (two trainer labels said "gym trainer"; now "personal trainer". The audit unit test TC-HRD-011-05 caught it, because the trainer work was only checked with the `src` tests) |
| Raw `.message` shown in a component | 0 |
| Task-table keys not in the catalogue by that name | 1,588 (same reasons as above: unbuilt and cancelled tasks, and names the build chose differently) |

Removed 13 trainer keys no screen uses (patient list error and search placeholder, workout page error, marking reload, load error and "by other", plan builder move up/down, inactive tag, start-too-far, note, name and start problems). The ones left belong to earlier tasks (shell home, sign-in, admin booking and OASIS, diet plans, patient list) and are not removed here without their owners' say.

Not done: the pseudo-localisation sweep in a browser (AC-7) and attaching the report to HRD-010 gate G11 (AC-8).

Unused keys, 2026-12-28:

- `META_DEFAULT_TITLE`
- `META_DEFAULT_DESCRIPTION`
- `COMMON_HOME_TITLE`
- `COMMON_HOME_DESCRIPTION`
- `COMMON_HOME_ERP_SETUP`
- `COMMON_HOME_ERP_CONNECTED`
- `COMMON_HOME_ERP_NOT_CONFIGURED`
- `COMMON_HOME_CONFIGURATION_HINT`
- `COMMON_BUTTON_SUBMIT`
- `COMMON_FIELD_EMAIL_LABEL`
- `COMMON_FIELD_EMAIL_PLACEHOLDER`
- `AUTH_SHOW_PASSWORD`
- `AUTH_HIDE_PASSWORD`
- `AUTH_VERIFICATION_REQUIRED`
- `COMMON_SORT_LAST_UPDATED`
- `SHELL_CLINICS_ARIA`
- `COMMON_SAVING_STATUS`
- `PATIENT_LIST_TABLE_ARIA`
- `PATIENT_LABS_SPARKLINE_ARIA`
- `CONSULT_JOIN_RECORD_ERROR`
- `ENDO_PRESCRIBE_UNKNOWN_FIELD_ERROR`
- `ENDO_MASTER_DUPLICATE_ERROR`
- `ADMIN_OASIS_REVIEW_SCORE_LABEL`
- `ADMIN_OASIS_REVIEW_SCORE_VALUE`
- `ADMIN_OASIS_REVIEW_NO_SCORE`
- `ADMIN_OASIS_SAVE_CONFLICT_ERROR`
- `ADMIN_PACKAGE_SAVED_TOAST`
- `ADMIN_BOOK_CLINIC_NOT_ASSIGNED_HELPER`
- `ADMIN_CALLBACKS_BOOK_SESSION_BUTTON`
- `ADMIN_RECORDS_LOAD_ERROR`
- `ADMIN_BOOK_DOCTOR_EXPERIENCE`
- `ADMIN_BOOK_DOCTOR_NO_FREE_TIME`
- `ADMIN_BOOK_DOCTOR_FRONT_DESK_BADGE`
- `DIET_REVIEW_SET_TARGETS`
- `DIET_MACRO_LOADING`
- `DIET_MACRO_SEVEN_SUMMARY`
- `DIET_MACRO_SEVEN_NO_LOG`
- `DIET_PLAN_LOAD_ERROR`
- `DIET_PLAN_VERSION_VIEWING`
- `DIET_PLAN_PUBLISH_UNSAVED`
- `DIET_PLAN_COPY_SAME_DAY_NOTE`
- `DIET_PLAN_COPY_NEEDS_SAVED`

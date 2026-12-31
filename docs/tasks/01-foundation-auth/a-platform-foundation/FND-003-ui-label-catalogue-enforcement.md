# FND-003 — UI label catalogue enforcement

| Field | Value |
| ----- | ----- |
| Epic | A — Platform foundation |
| Portal | All |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | none |
| FRD reference | DEVELOPMENT_PLAN.md section 3.5; README "UI labels rule" |

**Description** — Make the existing label mechanism (`src/constants/uiLabels.ts` -> `UI_LABEL`, mirrored in `public/ui-labels-en.json`, read by `useUiLabels().getUiLabel`, `LabelText`, `LabelButton`, server `getUiLabelValue`) enforceable: typed keys everywhere, a sync check between the TS catalogue and JSON, a test/lint that fails on missing keys and hard-coded user-visible strings, a README-conformant key naming migration, and role-parameterised labels. Today `AUTH_SIGN_IN_SUBTITLE` = "Signing in to the Endocrinologist portal", `AUTH_ROLE_FORBIDDEN` = "This account doesn't have Endocrinologist access." and `META_LOGIN_DESCRIPTION` = "Sign in to the FIXOBESE Endocrinologist portal." hard-code a role.

**Scope**
- In: sync script `scripts/check-ui-labels.ts` (keys equal in both files; every `{placeholder}` in a value has a matching typed argument; no duplicate keys; JSON `type` valid); ESLint rule or test scanning `src/**/*.{ts,tsx}` for JSX text nodes, string literals in `aria-*`, `title`, `placeholder`, `alt`, `label` props and `metadata` objects that are not label keys (allow-list for `className`, ids, routes); typed `getUiLabel(key, values)` with `values` required when the string has placeholders; role-parameterised labels; key rename migration table; mapping of FRD role synonyms; `npm run labels:check`.
- Out: the full-codebase audit report (HRD-011); label text for specific screens (owned by each task).

**Role-parameterised labels**

| Key | English value | Notes |
| --- | ------------- | ----- |
| COMMON_ROLE_DIETITIAN | Dietitian | maps FRD "Nutritionist" |
| COMMON_ROLE_ENDOCRINOLOGIST | Endocrinologist | |
| COMMON_ROLE_PERSONAL_TRAINER | Personal trainer | maps FRD "Gym coach"/"Gym trainer" |
| AUTH_SIGN_IN_SUBTITLE | Signing in to the {role} portal | was Endocrinologist-only; `{role}` filled from `COMMON_ROLE_*` |
| AUTH_ROLE_FORBIDDEN | This account doesn't have {role} access. | FRD wording for Dietitian and Endocrinologist; Trainer uses same pattern |
| META_LOGIN_DESCRIPTION | Sign in to the FIXOBESE {role} portal. | |

**Key rename table (old -> new)** — `BUTTON_CONTINUE` -> `COMMON_BUTTON_CONTINUE`; `BUTTON_SUBMIT` -> `COMMON_BUTTON_SUBMIT`; `BUTTON_SAVE` -> `COMMON_BUTTON_SAVE`; `BUTTON_CANCEL` -> `COMMON_BUTTON_CANCEL`; `BUTTON_TRY_AGAIN` -> `COMMON_BUTTON_TRY_AGAIN`; `FIELD_EMAIL_LABEL` -> `COMMON_FIELD_EMAIL_LABEL`; `FIELD_EMAIL_PLACEHOLDER` -> `COMMON_FIELD_EMAIL_PLACEHOLDER`; `FIELD_PASSWORD_LABEL` -> `COMMON_FIELD_PASSWORD_LABEL`; `FIELD_PASSWORD_PLACEHOLDER` -> `COMMON_FIELD_PASSWORD_PLACEHOLDER`; `VALIDATION_REQUIRED` -> `COMMON_VALIDATION_REQUIRED`; `VALIDATION_EMAIL_INVALID` -> `COMMON_VALIDATION_EMAIL_ERROR`; `VALIDATION_PASSWORD_MIN_LENGTH` -> `COMMON_VALIDATION_PASSWORD_MIN_ERROR`; `VALIDATION_FORM_INVALID` -> `ERR_VALIDATION`; `PAGE_NOT_FOUND_*` -> `ERR_PAGE_NOT_FOUND_*`; `ERROR_PAGE_*`/`ERROR_GLOBAL_*` -> `ERR_PAGE_*`/`ERR_GLOBAL_*`; `ACCESSIBILITY_HOME` -> `COMMON_HOME_ARIA`; `SHOWCASE_*` stay (AREA `COMMON` exception documented: showcase page is dev-only and is excluded from production sitemap); `HOME_*` -> `META_HOME_*`/`COMMON_HOME_*`; `AUTH_*`/`META_*` unchanged. Role-hard-coded text is not renamed but rewritten as above.

**Acceptance criteria**
- AC-1 Given `UI_LABEL` and `public/ui-labels-en.json`, when `labels:check` runs, then it fails if a key exists in one and not the other, if a key is not UPPER_SNAKE_CASE with an allowed AREA prefix (`COMMON|AUTH|SHELL|PATIENT|CONSULT|MEDICINE|ENDO|DIET|TRAINER|ERR|NOTIF|META|SHOWCASE`), or if a value placeholder is not listed in the typed values signature.
- AC-2 Given a component containing a JSX text literal ("Save"), a `placeholder="Search"`, an `aria-label="Close"` or a `metadata.title` string, when lint/test runs, then it fails and names file and line; strings used for `className`, `href`, `id`, `data-*` and `type` are ignored.
- AC-3 Given `getUiLabel("AUTH_SIGN_IN_SUBTITLE")` without `role`, then TypeScript compile fails; with `{ role: getUiLabel("COMMON_ROLE_DIETITIAN") }` it returns "Signing in to the Dietitian portal".
- AC-4 Given each of the three roles, then the sign-in subtitle, wrong-role message and login meta description render the correct role name; "Endocrinologist" appears nowhere in the catalogue except `COMMON_ROLE_ENDOCRINOLOGIST` and Endocrinologist-specific screens.
- AC-5 Given the migration, when every renamed key is used, then no old key remains referenced in `src/` (compile error on removal) and the JSON is regenerated in one commit.
- AC-6 Given a key missing at runtime from the fetched JSON (`NEXT_PUBLIC_UI_LABEL_URL_EN`), then `getUiLabel` falls back to `UI_LABEL` constant, and in test mode a missing key throws so tests fail.
- AC-7 Given FRD synonyms "Nutritionist", "Gym coach", "Gym trainer", then a unit test asserts none of them appears in any label value (except inside the mapping doc comment).

**Checklist**
- [x] Dev: sync script, lint rule/test, typed values, rename · [x] Labels: role keys + rename · [x] Authorization: n/a · [x] Audit: n/a · [x] Notifications: n/a · [x] API adapter: n/a · [x] Accessibility: n/a (rule covers aria strings) · [x] Responsive: n/a · [x] Tests written · [x] Docs: key-naming table in code comment, `labels:check` script (CI wiring deferred)

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-003-01 | Unit | P0 | Clean repo | Run `labels:check` | Exit 0 | AC-1 |
| TC-FND-003-02 | Unit | P0 | Add key `FOO_BAR` to TS only | Run check | Exit 1 naming `FOO_BAR` missing from JSON | AC-1 |
| TC-FND-003-03 | Unit | P1 | Add `BAD key: "x"` / `lower_case` key | Run check | Exit 1: invalid key style / AREA | AC-1 |
| TC-FND-003-04 | Unit | P0 | Temp component `<button>Save</button>` | Run lint rule | Error at that line; `<button>{getUiLabel("COMMON_BUTTON_SAVE")}</button>` passes | AC-2 |
| TC-FND-003-05 | Unit | P1 | Temp `<input placeholder="Search" aria-label="Close" />` | Run lint | Two errors | AC-2 |
| TC-FND-003-06 | Unit | P0 | Type test | `getUiLabel("AUTH_SIGN_IN_SUBTITLE")` without values | `tsc` error; with role value passes | AC-3 |
| TC-FND-003-07 | Component | P0 | Render sign-in with role Dietitian, Endocrinologist, Personal trainer | Read subtitle + trigger `role_forbidden` | "Signing in to the Dietitian portal" / "This account doesn't have Dietitian access." and equivalents for the other two roles | AC-4 |
| TC-FND-003-08 | Unit | P1 | Catalogue | Search values for "Nutritionist", "Gym coach", "Gym trainer" | 0 hits | AC-7 |
| TC-FND-003-09 | Unit | P1 | Catalogue | Search `src/` for old keys from rename table | 0 hits | AC-5 |
| TC-FND-003-10 | Unit | P1 | Test mode, JSON served without `ERR_NETWORK` | Call `getUiLabel("ERR_NETWORK")` | Production mode: constant fallback text; test mode: throws | AC-6 |
| TC-FND-003-LBL | Unit | P1 | Catalogue | All role keys above exist in both files; sign-in rendered with keys shows no literal | Pass | All |

## Implementation notes

Status: READY FOR REVIEW (branch `feature/platform-foundation`).

- `npm run labels:check` (`scripts/check-ui-labels.mjs`, helpers in `scripts/lib/`): TS/JSON key sync, key style + AREA prefix, placeholder parity, JSON type/value, duplicate keys, plus an AST scan (TypeScript compiler API) for hard-coded JSX text, `placeholder/title/alt/label/aria-*` props and `metadata` title/description. CI wiring deferred. This is a script rather than an ESLint rule; it names file and line.
- Typed placeholders: `LabelArgs<K>` makes `values` required exactly when the label contains `{placeholders}` (`getUiLabel`, `getUiLabelValue`, `getStaticUiLabel`, `LabelText`). `PlainUiLabelKey` restricts dynamic-key props (`LabelButton`, `TextField`, metadata helper) to placeholder-free labels.
- One resolver `resolveUiLabel` (fetched catalogue, then `UI_LABEL` constant; throws in test mode when the fetched catalogue lacks a key).
- Role labels: `COMMON_ROLE_DIETITIAN/ENDOCRINOLOGIST/PERSONAL_TRAINER` exist for showing a user's role after sign-in. **Single build for all portals (decision):** the sign-in subtitle, wrong-role message and login meta description are role-neutral ("staff portal") because the role is unknown before sign-in. AC-3/AC-4 and TC-FND-003-07 were adapted: typed-placeholder behaviour is proven with `AUTH_INVALID_CREDENTIALS`, and the test asserts no role name appears in those three labels.
- `NEXT_PUBLIC_PORTAL_ROLE` was added and then removed again: one build serves all three portals, so the role comes from the signed-in user at runtime.
- Rename migration applied across `src/` and `public/ui-labels-en.json` (see the rename table). Additions: `COMMON_APP_NAME/DESCRIPTION` (APP_* had no allowed AREA) and `ERR_NETWORK` (referenced by TC-10). Old keys are gone, so any stale reference is a compile error (AC-5).
- Tests: `src/lib/__tests__/ui-labels.test.tsx`, `scripts/__tests__/labels-check.test.ts` (TC-FND-003-01..10, LBL). TC-07 renders the real sign-in form for all three roles against an MSW 403 `role_forbidden` response.
- Verified locally: typecheck, lint (0 errors), build, `labels:check`, 31 tests pass.

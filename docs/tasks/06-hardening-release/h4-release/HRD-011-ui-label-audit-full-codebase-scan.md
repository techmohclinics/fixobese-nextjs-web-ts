# HRD-011 — UI-label audit (full-codebase scan)

| Field | Value |
| ----- | ----- |
| Epic | H4 — Release |
| Portal | All |
| Type | Task |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none (can run continuously; final run before release) |
| Depends on | FND-003, FND-019, feature tasks' label tables |
| FRD reference | DEVELOPMENT_PLAN.md section 3.5 ("add checks and tests for missing label keys"); README "UI labels rule" |

**Description** — Final and periodic proof that the label rule holds: no hard-coded user-visible text anywhere (components, hooks, providers, middleware, route metadata, API handlers, error/not-found pages, `manifest`, `sitemap`, `robots`, `icon`), every key used exists in both catalogues, every key in the task label tables exists, and no unused keys remain. FND-003 provides the automated rule; this task audits beyond what the rule can see and reports.

**Scope**
- In: automated scan (FND-003 rule at full strictness over `src/**`) plus manual review of dynamic strings (template literals, `toString`, `Intl` output, date/number formatting that embeds words), `alt`/`title`/`aria-*`, `document.title`, `metadata`, `manifest.ts` name/description, OG tags, API handlers returning `message`, error classes with display text, console output visible to users, `window.alert/confirm`, `Intl.DateTimeFormat` month names (must be formatted via locale formatter, not literal arrays), role/status enum -> label mapping; key completeness: every key referenced by `getUiLabel`, `LabelText`, `labelKey`/`placeholderKey` props exists in `UI_LABEL` and JSON; every key in every task's UI labels table (FND, SHR, END, DIE, TRN) exists; unused keys list; duplicate values list (candidates to merge); placeholder consistency (`{count}` usage matches calls); FRD-exact messages compared with catalogue values (diff report); synonyms ban ("Nutritionist", "Gym coach", "Gym trainer", "SMS" in verification copy); report with counts and exceptions list (for example brand "FIXOBESE", `name@fixobese.in` placeholder, technical IDs like "FXO-NNNN").
- Out: translation (no localization framework required now).

**Acceptance criteria**
- AC-1 Given the full scan, then 0 hard-coded user-visible strings remain in application code; any exception is on a documented allow-list (brand name, placeholders formats, technical tokens) approved by the tech lead.
- AC-2 Given key completeness, then 0 keys used in code are missing from `uiLabels.ts` or `ui-labels-en.json`, 0 keys exist in one file and not the other, and 0 keys from task label tables are missing.
- AC-3 Given unused keys, then the list is produced; unused keys are removed or justified (reserved for a pending task) before release.
- AC-4 Given FRD exact messages (sign-in, OTP, reset, invite, timeout, list footer, empty states, toasts) used across tasks, then the catalogue value equals the FRD text character for character (including the em dash in "Too many attempts — this account is locked for 15 minutes. Reset your password to unlock it now." and the middle dot in "One-time code · expires in 10 min"), except where the plan overrides (WhatsApp instead of SMS) and these overrides are listed.
- AC-5 Given role naming, then the UI contains "Dietitian", "Endocrinologist", "Personal trainer" only; no "Nutritionist", "Gym coach", "Gym trainer", and no verification copy mentions SMS.
- AC-6 Given API errors, then no raw backend message can reach the UI (grep for `error.message`/`.message` in render paths shows none except mapped labels).
- AC-7 Given the pseudo-localisation test (every label wrapped as `[[KEY]]`), then every screen in all three portals shows only `[[KEY]]` text apart from user data (names, IDs, dates, numbers) in a Playwright sweep of the main routes.
- AC-8 Given the final report, then counts (keys total, used, unused, exceptions) and any approved exceptions are attached to HRD-010 gate G11.

**Checklist**
- [ ] Dev (scripts/fixes) · [ ] Labels (fixes) · [ ] Authorization: n/a · [ ] Audit: n/a · [ ] Notifications (text of notifications in catalogue) · [ ] API adapter (error mapping check) · [ ] Accessibility (aria strings) · [ ] Responsive: n/a · [ ] Tests written (pseudo-loc sweep) · [ ] Docs (report)

**UI labels** — none new; this task may add or correct keys found missing, recorded in the report.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-011-01 | Unit | P0 | Repo at RC | Run scan with allow-list | 0 findings outside allow-list | AC-1 |
| TC-HRD-011-02 | Unit | P0 | Task label tables parsed from docs/tasks/*.md | Compare keys to catalogue (both files) | 0 missing/mismatched keys | AC-2 |
| TC-HRD-011-03 | Unit | P1 | Usage graph | List unused keys | Report produced; each removed or justified | AC-3 |
| TC-HRD-011-04 | Unit | P0 | FRD exact-message list (sign-in lock, OTP invalid, reset confirmation, timeout, footer "N of M", "No notifications yet.") | Compare strings | Character-exact (em dash, middle dot) | AC-4 |
| TC-HRD-011-05 | Unit | P1 | Catalogue | Search "Nutritionist", "Gym coach", "Gym trainer", "SMS" | 0 hits in values | AC-5 |
| TC-HRD-011-06 | Unit | P1 | Source | Search render paths for raw `.message` display | 0 hits; errors via `errorToLabelKey` | AC-6 |
| TC-HRD-011-07 | E2E | P1 | Pseudo-localisation mode | Crawl main routes of all roles | Only `[[KEY]]` text apart from data; no English literal | AC-7 |
| TC-HRD-011-08 | Manual | P1 | Report | Attach to G11 | Counts and exceptions documented | AC-8 |
| TC-HRD-011-LBL | Unit | P1 | n/a | Meta-test: scan fails when a literal "Save" is introduced in a sample file | Fails with file/line | All |

**Progress notes (2026-12-17)** — Script `scripts/audit-ui-labels.mjs` (`npm run labels:audit`) and the first report in [LABEL-AUDIT.md](../../LABEL-AUDIT.md): AC-1, AC-2 (code side), AC-3 (list), AC-5 and AC-6 hold. Open: the 460 task-table names for built tasks (decision), the FRD exact-message diff (AC-4) and the Playwright pseudo-localisation sweep (AC-7). Left IN PROGRESS for those.

**Progress notes (2026-12-18)** — AC-4 (the messages the task names), AC-5, AC-6 and the scan meta-test are now unit tests in `scripts/__tests__/label-audit.test.ts` (TC-HRD-011-04, 05, 06, LBL), so they run with the normal suite. Three unused booking keys removed (2,237 keys, 31 unused, all listed and justified or proposed for removal in [LABEL-AUDIT.md](../../LABEL-AUDIT.md)). Open: the rest of the FRD exact-message list (not in the repo), the pseudo-localisation sweep (AC-7, TC-HRD-011-07, needs a browser run), the 460 built-task names decision and the gate G11 attachment. Left IN PROGRESS.

**Progress notes (2026-12-28)** — Re-ran the audit on the current code: 3,044 keys, 3,002 used, 42 unused (listed in [LABEL-AUDIT.md](../../LABEL-AUDIT.md)), 0 raw `.message` in components. It found two trainer labels saying "gym trainer" (AC-5 broken, and TC-HRD-011-05 failing); both now say "personal trainer". Removed 13 unused trainer keys. Still open: the browser pseudo-localisation sweep (AC-7), the FRD exact-message list beyond the messages already tested, and attaching the report to HRD-010 gate G11. Checked with unit tests and the audit script only; not checked in a browser.


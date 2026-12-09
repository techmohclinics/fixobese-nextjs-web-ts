# FND-019 — CI quality pipeline and test foundations

| Field | Value |
| ----- | ----- |
| Epic | A — Platform foundation |
| Portal | All |
| Type | Task |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | none |
| FRD reference | DEVELOPMENT_PLAN.md section 8 ("unit, component, integration, authorization and end-to-end suites in CI using synthetic patients and deterministic clock/OTP/API fixtures; never use production health data") |

**Description** — Current `package.json` has `typecheck`, `lint`, `format:check` and husky/lint-staged only, and the repo has no test runner. Add the pipeline everything else depends on.

**Scope**
- In: GitHub Actions workflow (Node >= 22.22.1 per `engines`): install, `typecheck`, `lint`, `format:check`, `labels:check` (FND-003), unit/component tests, build, bundle secret scan (FND-002); unit/component runner (Vitest + React Testing Library + jsdom, `@testing-library/user-event`, `vitest-axe` for A11y; confirm tool choice in PR); API/route-handler tests against mocked ERPNext (MSW); Playwright project scaffold for E2E (smoke test: sign-in page renders) with CI job optional until environments exist; deterministic fixtures: fake clock helper (fixed `2026-12-08T09:15:00.000Z`, clinic timezone Asia/Kolkata), OTP fixture (always `123456` in stub mode only), synthetic patient generator (IDs `FXO-0001..`, names clearly fake, no real data), role/session fixtures (Dietitian, Endocrinologist, Personal trainer, deactivated, locked, wrong-role), ERPNext mock handlers; coverage report (informational, no gate initially); required status checks on `main`; test naming convention `TC-<ID>-NN` in test titles so test cases map to code; `npm test`, `npm run test:watch`, `npm run test:e2e` scripts.
- Out: writing the tests of other tasks; visual regression (HRD-005); performance (HRD-004).

**Acceptance criteria**
- AC-1 Given a pull request, then CI runs typecheck, lint, format check, label check, unit/component tests and build; any failure blocks merge (branch protection documented).
- AC-2 Given `npm test`, then the runner executes with jsdom, `@/` path alias resolves, `server-only` is stubbed, and the first sample tests pass (sign-in schema, a label test).
- AC-3 Given the deterministic fixtures, then tests can freeze time (`2026-12-08T09:15:00.000Z`), advance by minutes/days, and assert idle-timeout, OTP expiry (10 min), resend (30 s), lockout (15 min), reset token (30 min) boundaries without real waiting.
- AC-4 Given the synthetic patient fixture, then it generates deterministic patients (seeded), covers all three roles' scopes (care team, clinic, trainer assignment) and contains no real names, phone numbers or emails (unit test asserts domain `example.test`/`fixobese.test` and fake numbers `+91 90000 00xxx`).
- AC-5 Given the MSW ERPNext handlers, then tests can simulate 200/400/401/403/404/409/423/429/5xx/timeout per endpoint.
- AC-6 Given a test titled without a `TC-` id prefix in the cases folder, then a lint rule/script warns (naming convention).
- AC-7 Given the pipeline run time, then PR checks finish in under 10 minutes on a clean cache (budget).
- AC-8 Given secrets, then CI uses no production credentials and fails the secret scan if `ERPNEXT_API_SECRET` strings appear in artifacts.

**Checklist**
- [ ] Dev · [ ] Labels: n/a (CI) · [ ] Authorization: n/a · [ ] Audit: n/a · [ ] Notifications: n/a · [ ] API adapter (MSW) · [ ] Accessibility (vitest-axe set up) · [ ] Responsive: n/a · [ ] Tests written (sample tests) · [ ] Docs (scripts listed in PR; no new .md)

**UI labels** — none.

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-019-01 | Manual | P0 | PR with a type error | Push | CI red on typecheck; merge blocked | AC-1 |
| TC-FND-019-02 | Unit | P0 | Local | `npm test` | Runner starts; sample tests pass; `@/` alias and `server-only` stub work | AC-2 |
| TC-FND-019-03 | Unit | P0 | Fake clock helper | Freeze; advance 10 min + 1 ms; 30 s; 15 min; 30 min | Boundary helpers report expired exactly after the thresholds | AC-3 |
| TC-FND-019-04 | Unit | P1 | Seeded generator | Generate 50 patients twice with seed 1 | Identical lists; all emails end `.test`; phones `+91 90000 00xxx` | AC-4 |
| TC-FND-019-05 | API | P1 | MSW handler matrix | Call endpoint with each scenario | Each returns configured status/body | AC-5 |
| TC-FND-019-06 | Unit | P3 | Test file named `login.test.ts` without TC id | Run naming script | Warning listed | AC-6 |
| TC-FND-019-07 | Manual | P2 | Clean-cache CI run | Measure | < 10 minutes | AC-7 |
| TC-FND-019-08 | Manual | P1 | Sentinel secret in env | CI build + scan | Scan fails if secret in artifacts; passes otherwise | AC-8 |
| TC-FND-019-LBL | Unit | P3 | n/a | Label check job present and green | CI step `labels:check` runs | All |

## Implementation notes

Status: READY FOR REVIEW (branch `feature/platform-foundation`).

- Runner: Vitest 5 + React Testing Library + jsdom + vitest-axe (registered in `vitest.setup.ts`); `@/` alias and `server-only` stub in `vitest.config.mts`. Scripts: `test`, `test:watch`, `test:coverage`, `test:e2e`, `test:names`.
- Fixtures in `src/test/`: frozen clock (`2026-12-08T09:15:00.000Z`, OTP 10 min, resend 30 s, lockout 15 min, reset 30 min), stub OTP `123456`, seeded synthetic patients (`@fixobese.test`, `+91 90000 00xxx`), role/session fixtures, MSW ERPNext scenario handlers (200/400/401/403/404/409/423/429/500/503/timeout; unhandled requests fail the test).
- `scripts/check-test-names.mjs` warns on test titles without a `TC-<ID>-NN` prefix.
- Playwright scaffold + smoke test in `e2e/` (browsers not installed locally, so not run yet; CI job optional).
- **Deviation:** this repo uses GitLab CI (synced to Bitbucket), not GitHub Actions. The gate is `.gitlab-ci.quality.yml` (typecheck, lint, format:check, test:names, coverage, build), included from `.gitlab-ci.yml`. `labels:check` is added by FND-003 and the secret scan by FND-002. Required status checks / branch protection must be set by a maintainer in GitLab (AC-1, TC-01, TC-07 need a real pipeline run).
- Fixed 3 pre-existing lint errors that would have failed the gate (`<a>` to `<Link>` in not-found and showcase; `DonutChart` render mutation).
- Note: `format:check` reports CRLF files on a Windows checkout (autocrlf); the repo content is LF so CI on Linux is unaffected.
- Dependencies pinned to exact versions, matching the repo convention.
- Verified locally: typecheck, lint (0 errors), build, `npm test` (15 pass), `test:names`.

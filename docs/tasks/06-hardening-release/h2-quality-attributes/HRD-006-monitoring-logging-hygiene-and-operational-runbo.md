# HRD-006 — Monitoring, logging hygiene and operational runbook

| Field | Value |
| ----- | ----- |
| Epic | H2 — Quality attributes |
| Portal | All |
| Type | Task |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | OD-1 (who owns audit/ops logs: ERPNext vs portal), OD-2 (WhatsApp provider status signals) |
| Depends on | FND-001, FND-002, FND-015 |
| FRD reference | DEVELOPMENT_PLAN.md section 6 and 7 ("Never log sensitive payloads"), section 11 (done: "operational failure behavior documented"), section 2 (never log passwords, OTPs, tokens, attachment contents) |

**Description** — Make production operable and safe: structured logs with redaction, error tracking, health checks, metrics and alerts for the flows that matter (sign-in, OTP delivery, ERPNext calls), and a runbook for the operators.

**Scope**
- In: logger wrapper (JSON lines: timestamp UTC ISO, level, request id, route, user id (opaque), role, status, duration; no bodies); redaction (FND-002/FND-015 helper) with CI scan; client error reporting that strips URLs of tokens (`/reset-password?token=`, `/activate-invite?token=`) and form values; health endpoint (`/api/health`: app up, labels JSON reachable, ERPNext reachable with 2 s timeout, never returns secrets or versions); metrics: sign-in failure rate, lock count, OTP send failures, OTP verify failure rate, 5xx rate, ERPNext p95 latency, timeout rate, rate-limit hits, session revocations; alert thresholds (proposal: 5xx > 2% for 5 min; OTP send failure > 5% for 10 min; ERPNext p95 > 3 s for 10 min; health failing 3 checks); dashboards; runbook document in the ops wiki (not in repo) covering listed scenarios; log retention and access policy (OD-1/clinical audit retention).
- Out: choosing the vendor (decide in PR: Sentry/Datadog/Grafana etc.); ERPNext-side monitoring.

**Acceptance criteria**
- AC-1 Given an E2E run that uses sentinel values (password `Passw0rd1`, OTP `123456`, reset token `RESET-SENTINEL`, invite token `INVITE-SENTINEL`, patient name `Test Patient Alpha`, prescription note `NOTE-SENTINEL`, file bytes `%PDF-SENTINEL`), when all application, access and error logs and client error reports are scanned, then 0 occurrences of any sentinel are found.
- AC-2 Given any request, then one structured log line exists with request id, route, status, duration and opaque user id; no request/response bodies, headers `Authorization`/`Cookie`, or query strings with tokens.
- AC-3 Given the health endpoint, then it returns 200 with component statuses when healthy, 503 when ERPNext is unreachable (2 s timeout) while still serving the sign-in page, and never includes secrets, hostnames of internal systems or stack traces.
- AC-4 Given metrics, then each listed metric is emitted and visible on a dashboard; a simulated OTP provider outage (send failures 100%) triggers the alert within the configured window.
- AC-5 Given client-side errors, then reports contain error name, sanitized stack and route pattern (`/patients/:id`), but no query strings, form values, patient names or IDs (IDs replaced by pattern).
- AC-6 Given the runbook, then it covers: OTP/WhatsApp provider outage and fallback; ERPNext outage and timeouts; mass lockout complaints and manual unlock path; audit-store failure; deactivation/session revocation not taking effect; label JSON unavailable (fallback to constants in code); secret rotation; rollback procedure; incident severity and contacts; each with detection, impact, steps, owner and escalation.
- AC-7 Given a drill (tabletop or staging), then at least two runbook scenarios (OTP outage, ERPNext outage) are executed end to end and the runbook is corrected from findings.
- AC-8 Given retention, then log and audit retention periods and access roles are documented and approved (OD-1).

**Checklist**
- [ ] Dev · [ ] Labels: n/a (ops) · [ ] Authorization (log/dashboard access) · [ ] Audit (retention) · [ ] Notifications: alert routing · [ ] API adapter (health check) · [ ] Accessibility: n/a · [ ] Responsive: n/a · [ ] Tests written (log scan) · [ ] Docs (runbook)

**UI labels** — none (health endpoint is non-UI).

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-HRD-006-01 | E2E | P0 | Sentinel data set, log capture on | Run sign-in+OTP, reset, invite, prescription with note/PDF, a failing request | Scan logs/reports: 0 sentinel hits | AC-1 |
| TC-HRD-006-02 | API | P0 | Log capture | Call 5 routes incl. one failing | Each has one JSON line with request id/route/status/duration; no body/Authorization/Cookie | AC-2 |
| TC-HRD-006-03 | API | P1 | ERPNext mock down | GET `/api/health`; GET sign-in page | 503 with component statuses; sign-in page still 200; no secrets/stack | AC-3 |
| TC-HRD-006-04 | Manual | P1 | Staging with provider stub failing | Fail OTP sends at 100% for 10 min | Alert fires within window; dashboard shows spike | AC-4 |
| TC-HRD-006-05 | Unit | P1 | Client reporter | Throw error on `/reset-password?token=abc` with form value | Report route `/reset-password`, no token/value | AC-5 |
| TC-HRD-006-06 | Manual | P1 | Runbook | Review checklist of 8 scenarios | Each has detection, impact, steps, owner, escalation | AC-6 |
| TC-HRD-006-07 | Manual | P2 | Staging | Drill OTP outage and ERPNext outage | Executed; runbook updated | AC-7 |
| TC-HRD-006-08 | Manual | P2 | Policy doc | Verify retention/access approvals recorded | Approved | AC-8 |
| TC-HRD-006-LBL | Unit | P3 | n/a | No new UI strings | Pass | All |

**Progress notes (2026-12-18)** — Built the part that needs no vendor or decision: `src/lib/logging/log.ts` (JSON lines with UTC time, level, event; values redacted, only short scalars kept; `opaqueId`; `routePattern`), one `erp_call` line per ERP call with request id, method, status and duration (`v1-client.ts`), `src/instrumentation.ts` (`onRequestError`: error type, route pattern, digest, no message), `GET /api/health` (200 or 503, component statuses only, ERP check times out at 2 s), browser error reports (`client-report.ts`, `POST /api/client-errors`, sent from `error.tsx` and `global-error.tsx`; route pattern, file-name-only stack, no message, query, value or ID), tests `src/lib/logging/logging.test.ts` (TC-HRD-006-01 sentinel scan, 02, 03, 05) and the first runbook [RUNBOOK.md](../../RUNBOOK.md) with the eight scenarios. Not done: a request line for every portal route (today the per-call line is the ERP call, plus server errors; a route wrapper is a follow-up if the vendor needs it), metrics, alerts and dashboards (vendor not chosen), the staging drills (AC-7), log retention and access (OD-1), and OD-2 provider signals. The sentinel scan runs against the logger and the ERP client, not yet through a full browser run (TC-HRD-006-01 E2E). Left IN PROGRESS.

# FND-015 — Audit trail primitives

| Field | Value |
| ----- | ----- |
| Epic | C — Portal shell and notifications |
| Portal | All three |
| Type | Feature |
| Priority | P1 |
| Initial status | BACKLOG |
| Blocked by | OD-1 (audit semantics, who writes: ERPNext or portal) |
| Depends on | FND-001, FND-004 |
| FRD reference | Endocrinologist 10 ("user, role, action, record and timestamp YYYY-MM-DDTHH:MM:SS.SSSZ"); Dietitian 1.1 and 11; DEVELOPMENT_PLAN.md 3.7 and 2 |

**Description** — Two halves. (1) Server helper `audit.record({ actor, role, action, recordType, recordId, outcome, meta })` for events the portal itself must record (sign-in failures/locks, denied writes, OTP events) and a contract for ERPNext-recorded mutations; (2) UI rendering of server-generated events in the Comments / Activity panel (timeline) with consistent actor/role/action/record/time presentation. Never log passwords, OTPs, reset/invite tokens, session tokens or attachment contents.

**Scope**
- In: event schema + zod; timestamp util `toUtcIso(date)` -> `YYYY-MM-DDTHH:MM:SS.SSSZ` (always UTC, always 3 ms digits); redaction filter (denylist keys and value patterns: 6-digit OTP-like values in `otp|code` keys, JWT-like strings, `token`, `password`, `authorization`, file contents/base64); audit-failure policy (primary action result is not changed by audit write failure for denied/failure events, but is failed for mutations if backend requires atomic audit — decided with OD-1; failures are logged to ops with request id); Activity timeline component (extends FND-004 timeline): actor + role chip, action text, record link, relative/absolute time, newest first; empty state; pagination "Load more"; activity text produced by label keys with `{actor}`, `{patient}`, `{consultant}` placeholders (examples "Joined the online consult with <patient>", "Referred <patient> to <consultants>" are owned by portal tasks).
- Out: persistence implementation (ERPNext/OD-1); event catalogue of each portal (portal tasks).

**Acceptance criteria**
- AC-1 Given any audited event, then the stored/sent record has `actor`, `role`, `action`, `record` (type+id) and `timestamp` in UTC ISO `YYYY-MM-DDTHH:MM:SS.SSSZ` (for example `2026-12-08T09:15:03.007Z`), with milliseconds always three digits and a literal `Z`.
- AC-2 Given a payload containing `password`, `otp`, `code`, `token`, `resetToken`, `inviteToken`, `authorization`, cookies or file contents, when passed to `audit.record` or the logger, then those fields are removed or `[redacted]` and the event still succeeds.
- AC-3 Given a sign-in failure, a lock, a wrong-role denial and a denied write, then each produces exactly one audit event with outcome `failure|locked|denied` and no sensitive content.
- AC-4 Given the audit store is unavailable, then (a) for failure/denied events the user flow continues and an operational error is logged with the request id; (b) for mutations the behaviour follows the OD-1 policy (default proposal: the mutation is rejected with `ERR_SERVER` rather than committed unaudited) and is covered by HRD-002.
- AC-5 Given server-provided activity events, then the Activity timeline renders newest first with actor name, role chip, action text and time (clinic local, "DD MMM YYYY HH:MM"); the raw UTC string is available via `title`/`dateTime` attribute.
- AC-6 Given zero events, then an empty state shows; given a failing fetch, then an inline error with retry shows.
- AC-7 Given event ordering and duplicates, then identical event ids render once and ordering is by timestamp then id.
- AC-8 Given timestamps near midnight or DST-free zone IST (+05:30), then UTC storage renders correctly in local time (23:45 UTC on 31 Dec shows 05:15 on 01 Jan IST).

**Checklist**
- [ ] Dev · [ ] Labels · [ ] Authorization (activity visibility follows record scope) · [ ] Audit (this task) · [ ] Notifications: n/a · [ ] API adapter (`audit.list(recordRef)`) · [ ] Accessibility (list semantics, time elements) · [ ] Responsive · [ ] Tests written · [ ] Docs (event schema in code comments)

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| COMMON_ACTIVITY_TITLE | Comments / Activity | Panel heading (FRD name) |
| COMMON_ACTIVITY_EMPTY | No activity yet. (proposed) | Empty |
| COMMON_ACTIVITY_ACTOR_ROLE | {actor} · {role} | Entry header |
| COMMON_ACTIVITY_LOAD_MORE | Load more (proposed) | Footer |
| COMMON_ACTIVITY_LOAD_ERROR | We couldn't load activity. (proposed) | Error |
| COMMON_ACTIVITY_TIME_FORMAT | {date} · {time} | Entry time |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-015-01 | Unit | P0 | Date 2026-12-08T09:15:03.007Z and 2026-12-08T09:15:03.000Z | `toUtcIso` | "2026-12-08T09:15:03.007Z" and "2026-12-08T09:15:03.000Z" (no trimming of ms) | AC-1 |
| TC-FND-015-02 | Unit | P0 | Payload with password, otp "123456", token, authorization, base64 file | `audit.record` (spy sink) | Sink payload has `[redacted]`/absent for all; event recorded | AC-2 |
| TC-FND-015-03 | API | P0 | Sign-in failure, lock, wrong role, denied POST | Trigger each | 4 events, correct outcome values, one each, no sensitive fields | AC-3 |
| TC-FND-015-04 | API | P1 | Audit sink throws | Denied write; then a mutation (policy: reject) | Denied: user sees normal denial, ops log has request id; mutation: rejected with ERR_SERVER, no commit | AC-4 |
| TC-FND-015-05 | Component | P0 | 3 events | Render | Newest first; actor, role chip, text, time; `<time datetime>` ISO | AC-5 |
| TC-FND-015-06 | Component | P1 | 0 events; API 500 | Render | Empty message; error with retry | AC-6 |
| TC-FND-015-07 | Unit | P1 | Duplicate id e1 ×2; two events same second | Merge | One e1; stable order by timestamp then id | AC-7 |
| TC-FND-015-08 | Unit | P1 | 2026-12-31T23:45:00.000Z, TZ Asia/Kolkata | Format | "01 Jan 2027 05:15" | AC-8 |
| TC-FND-015-09 | Authz | P0 | Dietitian out of patient scope | Request patient activity API | Same as not found (FND-012) | AC-5 |
| TC-FND-015-LBL | Unit | P1 | Catalogue | Keys exist; panel with keys shows no English | Pass | All |

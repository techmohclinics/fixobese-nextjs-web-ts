# Operations runbook (HRD-006 draft)

Draft kept in the repo so it can be reviewed with the code. The task asks for it in the ops wiki: copy it there once owners and contacts are filled in. Items marked **TBD** need a decision (OD-1 audit and ops log ownership, OD-2 WhatsApp provider status signals) or a name.

## What the portal writes and exposes

| What | Where | Notes |
| --- | --- | --- |
| One JSON line per ERP call (`event: erp_call`) | server stdout | `ts`, `level`, `requestId`, `method`, `status`, `durationMs`. No body, header, query or token. |
| Failed ERP call (`erp v1 request failed`) | server stdout | `requestId`, `method`, `status` or `kind` (`network`, `timeout`), `code`, `durationMs`. |
| Server errors (`event: request_error`) | server stdout, from `src/instrumentation.ts` | `name`, route pattern, method, `digest`. No message. |
| Browser errors (`event: client_error`) | server stdout, from `POST /api/client-errors` | error name, route pattern (`/patients/:id`), short stack with file names only. |
| Audit entries (`audit`) | server stdout and the ERP | owner of the long-term store: TBD (OD-1). |
| Health | `GET /api/health` | 200 `ok`, or 503 `degraded` with `app`, `labels`, `erp` as `up` or `down`. The ERP check times out after 2 seconds. Nothing else is returned. |

Every value goes through `redact` (`src/lib/security/redact.ts`); `src/lib/logging/logging.test.ts` scans the output for the sentinel values from the task (password, OTP, reset and invite tokens, patient name, note, file bytes).

## Metrics and alerts (to configure in the chosen vendor, TBD)

| Metric | Source | Alert (proposal) |
| --- | --- | --- |
| 5xx rate | `request_error` and `erp_call` with `status >= 500` | above 2% for 5 minutes |
| ERP p95 latency | `erp_call.durationMs` | above 3 s for 10 minutes |
| ERP timeout rate | failed call with `kind: timeout` | above 2% for 10 minutes |
| Sign-in failure rate, lock count | `erp_call` for `auth.staff_login` with `code` `INVALID_CREDENTIALS`, `ACCOUNT_LOCKED` | sudden rise over the weekly baseline |
| OTP send failures, OTP verify failure rate | `erp_call` for `auth.staff_resend_otp`, `auth.staff_verify_otp` | send failures above 5% for 10 minutes |
| Rate-limit hits | `rate_limited` answers | review daily |
| Session revocations | `auth` audit entries | review daily |
| Health | `/api/health` every minute | 3 failed checks in a row |

## Severity

| Level | Meaning | First response | Escalate after |
| --- | --- | --- | --- |
| S1 | Nobody can sign in, or staff see another clinic's patient | page the on-call developer now | 15 minutes: tech lead, then product owner |
| S2 | One flow broken for many (booking, prescribing) or the ERP is slow | on-call within 30 minutes | 1 hour: tech lead |
| S3 | One user or one screen affected, workaround exists | next working day | 3 days: tech lead |

Contacts: on-call developer **TBD**, tech lead **TBD**, ERP team **TBD**, WhatsApp provider support **TBD**.

## Scenarios

Each has detection, impact, steps, owner and escalation.

### 1. OTP or WhatsApp provider outage
- **Detection:** OTP send failures alert; users report no code; `auth.staff_resend_otp` errors in `erp_call`.
- **Impact:** staff cannot finish sign-in (password step works, code never arrives). Already signed-in staff are not affected.
- **Steps:** confirm in the ERP team's provider dashboard; ask the ERP team to switch to the fallback channel if one is configured (OD-2: which signals the provider gives, TBD); tell clinics to wait and retry after the resend countdown; do not raise the attempt limits.
- **Owner:** ERP team for the provider, portal on-call for communication. **Escalate:** S1 if over 15 minutes.

### 2. ERP outage or timeouts
- **Detection:** `/api/health` 503 with `erp: down`; timeout and 5xx alerts; screens show the "can't be loaded right now" lines.
- **Impact:** every signed-in screen fails to load or save; the sign-in page still loads. Saves are not retried silently: the user sees an error and the Idempotency-Key is kept for a safe retry.
- **Steps:** check the ERP status with the ERP team; confirm the portal's `ERPNEXT_BASE_URL` is unchanged; do not restart the portal (it holds no state); after recovery check that no booking was done twice (look for repeated `requestId` pairs on `scheduling.book`).
- **Owner:** ERP team. **Escalate:** S1 immediately when the whole ERP is down.

### 3. Mass lockout complaints and manual unlock
- **Detection:** lock counts rise; several clinics report "account locked".
- **Impact:** staff locked for 15 minutes after repeated wrong passwords or codes.
- **Steps:** the user can reset the password to unlock at once (the lock message says so); for a person who cannot, the ERP team clears the lock on the user in the ERP (the portal has no unlock button); if many users are locked at the same time check for a shared cause (an OTP provider problem making codes fail).
- **Owner:** ERP team for unlocking, portal on-call for diagnosis. **Escalate:** S2 above 10 users.

### 4. Audit-store failure
- **Detection:** `audit write failed` log lines.
- **Impact:** the action still completes; the audit entry for it is missing from the ERP (the line in stdout still exists, redacted).
- **Steps:** confirm the ERP audit endpoint; keep the stdout lines for the period; ask the ERP team to back-fill from them; do not turn auditing off.
- **Owner:** ERP team (store), portal on-call (lines). **Escalate:** S2; S1 if the ERP says audit entries cannot be recovered. Retention: TBD (OD-1).

### 5. Deactivation or session revocation not taking effect
- **Detection:** a deactivated person still reaches a screen; a support ticket.
- **Impact:** access that should have ended. The portal checks the session against the ERP on each call, so the cause is on the ERP side or a cached token.
- **Steps:** confirm the user is inactive in the ERP; ask the ERP team to revoke the refresh token; confirm the next call answers 401 and the portal clears the cookies; record the time between deactivation and the first refused call.
- **Owner:** ERP team. **Escalate:** S1 if a deactivated user still reads patient data.

### 6. Label file unavailable
- **Detection:** `/api/health` shows `labels: down`; screens show label keys or the bundled English.
- **Impact:** wording only. The portal falls back to the constants bundled in the code (`src/constants/uiLabels.ts`), so screens stay usable.
- **Steps:** check that `public/ui-labels-en.json` (or the URL in `NEXT_PUBLIC_UI_LABEL_URL_EN`) is served; redeploy the last good build if the file is damaged.
- **Owner:** portal on-call. **Escalate:** S3.

### 7. Secret rotation
- **Detection:** scheduled, or after a suspected leak.
- **Impact:** the ERP credentials and `SESSION_SECRET`. Changing `SESSION_SECRET` ends every session.
- **Steps:** create the new values; update the environment of staging, then production, in a quiet period; restart; check `/api/health`; revoke the old values in the ERP; tell clinics that staff will sign in again. Never paste a secret in a ticket or chat.
- **Owner:** tech lead. **Escalate:** S1 if a leak is suspected.

### 8. Rollback
- **Detection:** a release raises 5xx or breaks a main flow.
- **Impact:** depends on the release.
- **Steps:** redeploy the previous build from the pipeline; the portal has no database, so there is nothing to migrate back; check `/api/health` and one sign-in; open an S2 for the cause. If the release came with an ERP change, roll back with the ERP team together.
- **Owner:** on-call developer. **Escalate:** tech lead if the previous build also fails.

## Drills (AC-7)

Not yet run. Plan: in staging, run scenario 1 with the provider stubbed to fail, and scenario 2 by pointing `ERPNEXT_BASE_URL` at a closed port; time detection and recovery, then correct this page from what was missed.

## Retention and access (AC-8)

TBD with OD-1: how long stdout logs and audit entries are kept, who may read them, and who may read dashboards.

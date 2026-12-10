# FND-017 — Submit safety

| Field | Value |
| ----- | ----- |
| Epic | E — Submit safety |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | OD-1 (idempotency-key support and concurrency tokens in ERPNext) |
| Depends on | FND-001, FND-004 |
| FRD reference | DEVELOPMENT_PLAN.md section 6 ("Double submit, timeout after server commit, retry/idempotency, partial save, lost network, session expiry during unsaved form, stale-data conflict") and 3.6 ("Never show a successful save unless the server confirms it") |

**Description** — One mutation helper `useSafeSubmit` used by every write: generates an idempotency key per user intent, blocks double submit, recovers when the response is lost after the server committed, surfaces stale-data conflicts, handles lost network and partial saves, guards unsaved changes, and maps errors to labels. Success is shown only after a confirmed server response.

**Scope**
- In: idempotency key (uuid v4 generated when the form opens or on first submit, reused on retry of the same intent, rotated after success or an explicit edit); `Idempotency-Key` header through the Next.js route to ERPNext; disabled submit + `aria-busy` while pending; click/Enter debounce; timeout-after-commit recovery (on timeout/network failure for a keyed request, query status by key or re-fetch the record before offering retry; never auto-resubmit non-idempotent calls without a key); optimistic-concurrency token (`modified`/`version`) sent on updates and 409 -> conflict dialog with "Reload latest" (no silent overwrite); lost-network banner (`navigator.onLine` + failed request) and retry; partial save contract (multi-part saves report per-part status; UI keeps the form open and highlights what failed); unsaved-changes guard (`beforeunload` + route-change interception + dialog "Keep editing / Discard"); error-to-label mapping using FND-001; no draft persistence (FND-011).
- Out: ERPNext idempotency implementation (OD-1); specific forms (portal tasks).

**Acceptance criteria**
- AC-1 Given Save is clicked twice within 300 ms (or Enter + click), then exactly one request is sent (same idempotency key if a second is somehow sent) and the button is disabled with a busy indicator until the response.
- AC-2 Given a prescription-issue style POST that times out after the server committed, when the user retries, then the same `Idempotency-Key` is sent and the server returns the original result; exactly one record exists; the UI shows success only after receiving a confirmed response (or after the status check proves the commit).
- AC-3 Given a timeout with no key support available (contract missing), then the UI does not auto-retry, shows `ERR_COMMIT_UNKNOWN` ("We couldn't confirm...") and a "Check status" action that refetches the record, never a success state.
- AC-4 Given an update with stale `version`, then the server 409 produces the conflict message with Reload latest (the user's unsaved edits stay visible in the form until they choose Reload); no overwrite occurs.
- AC-5 Given the network is lost before sending, then the UI shows the offline banner/message, keeps form data in memory, and re-enables Save; after reconnection a manual retry sends one request.
- AC-6 Given a partial save (for example record saved, attachment failed), then the response lists failed parts, the UI says what saved and what failed, the form stays open, and retry only re-sends failed parts.
- AC-7 Given unsaved changes, when the user navigates away, closes the tab or presses Cancel/Esc, then a confirm dialog "Discard unsaved changes?" appears; Keep editing returns; Discard proceeds; no prompt when the form is pristine or just saved.
- AC-8 Given session expiry during an unsaved form (FND-011), then submit returns 401, the user is redirected to sign-in, the data is discarded and no duplicate write occurs after re-login.
- AC-9 Given any error, then the displayed text is the label mapped from error kind/code (FND-001), never the backend text; field errors map to fields.
- AC-10 Given success, then a toast/inline success message (label) appears only after a 2xx confirmed response and the form resets its dirty state.
- AC-11 Given two rapid different edits (edit, save, edit, save), then each save has its own key and ordering is preserved; stale response of the first does not overwrite state from the second.

**Checklist**
- [x] Dev · [x] Labels · [x] Authorization: n/a (server decides) · [ ] Audit (idempotent replay must not double-audit: ERP side) · [ ] Notifications (replay must not double-notify: ERP side) · [x] API adapter (header + version fields) · [x] Accessibility (busy state, dialog) · [x] Responsive · [x] Tests written · [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| COMMON_SAVING_STATUS | Saving... (proposed) | Busy label |
| COMMON_UNSAVED_TITLE | Discard unsaved changes? (proposed) | Guard dialog |
| COMMON_UNSAVED_BODY | You have changes that haven't been saved. (proposed) | Guard dialog |
| COMMON_UNSAVED_STAY_BUTTON | Keep editing (proposed) | Guard dialog |
| COMMON_UNSAVED_DISCARD_BUTTON | Discard (proposed) | Guard dialog |
| ERR_COMMIT_UNKNOWN | We couldn't confirm that your changes were saved. Check before trying again. (proposed) | Timeout without key |
| ERR_CHECK_STATUS_BUTTON | Check status (proposed) | Recovery |
| ERR_CONFLICT_RELOAD_BUTTON | Reload latest (proposed) | Conflict |
| ERR_OFFLINE_BANNER | You are offline. Changes can't be saved until you reconnect. (proposed) | Banner |
| ERR_PARTIAL_SAVE | Some changes were saved, but {failedParts} could not be saved. (proposed) | Partial |
| existing: ERR_CONFLICT, ERR_NETWORK, ERR_TIMEOUT, ERR_SERVER, COMMON_BUTTON_TRY_AGAIN | | |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-017-01 | Component | P0 | Slow mock API (1 s) | Double-click Save; press Enter then click | 1 request; button disabled + `aria-busy` | AC-1 |
| TC-FND-017-02 | API | P0 | Mock commits then drops response | Submit, see timeout, press Retry | Same Idempotency-Key; 1 record; UI shows success only after confirmed response | AC-2, AC-10 |
| TC-FND-017-03 | Component | P0 | Contract without key support | Submit; timeout | No auto-retry; "We couldn't confirm that your changes were saved. Check before trying again."; Check status refetches; no success toast | AC-3 |
| TC-FND-017-04 | API | P0 | Record version 5; server now 6 | Save edited form | 409; conflict message; edits still visible; Reload latest loads v6 and discards edits only on user choice | AC-4 |
| TC-FND-017-05 | Component | P1 | `navigator.onLine=false` / fetch fails | Click Save | Offline message; data kept; Save re-enabled; after online, one retry = one request | AC-5 |
| TC-FND-017-06 | API | P1 | Save ok, attachment fails | Submit | Message lists failed part; form open; retry sends attachment only | AC-6 |
| TC-FND-017-07 | Component | P0 | Dirty form | Click Cancel; navigate; `beforeunload` | Guard dialog; Keep editing stays; Discard leaves; pristine form: no dialog | AC-7 |
| TC-FND-017-08 | E2E | P1 | Session expired (clock) | Submit dirty form | 401 -> sign-in; after sign-in no record created; form empty | AC-8 |
| TC-FND-017-09 | Unit | P1 | Error kinds | Map each kind and field errors | Labels only; no backend text | AC-9 |
| TC-FND-017-10 | Unit | P2 | Two saves overlapping, first response arrives last | Run | Final state = second save | AC-11 |
| TC-FND-017-LBL | Unit | P1 | Catalogue | Keys exist; dialogs/banners with keys show no English | Pass | All |

## Implementation notes (2026-12-10)

- `useSafeSubmit` (`src/hooks/use-safe-submit.ts`): `run`, `retry`, `checkStatus`, `markEdited`, `reset`, `submitProps` (disabled + `aria-busy`). Pure rules in `src/lib/submit/safe-submit.ts` (`keyedRequest(key)` adds `Idempotency-Key` and the safe-retry flag, `PartialSaveError`, `classifyFailure`). UI: `SubmitFeedback` (offline banner, error text, Try again / Check status / Reload latest) and `UnsavedChangesDialog` with `useUnsavedGuard`.
- Rules: one request per intent (a second click returns the in-flight promise); one key per intent, kept on retry, rotated after success or after `markEdited()`; a late answer of an older save is ignored; success (toast + `onSuccess`) only after a confirmed answer.
- **ERP contract:** `Idempotency-Key` is documented only for `portal.patient.create_minimal` (portal.md; a replay returns the first answer, a different body gives `IDEMPOTENCY_KEY_REUSED`). For any write without it, pass `keySupport: false` and a `verify` re-fetch: a timeout then shows `ERR_COMMIT_UNKNOWN` and never a blind retry. No concurrency token (`modified`/`version`) is documented yet: a 409 from the ERP is shown as a conflict, and the form sends the token once the contract names it.
- Open: browser Back inside the app is not intercepted by the unsaved guard (Next.js has no hook); AC-8 is covered by a component test, not Playwright (browsers not installed).
- Tests TC-FND-017-01..10 and -LBL in `src/components/ui/__tests__/submit-safety.test.tsx`.

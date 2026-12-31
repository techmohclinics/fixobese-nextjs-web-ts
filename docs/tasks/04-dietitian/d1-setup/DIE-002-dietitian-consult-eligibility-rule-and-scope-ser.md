# DIE-002 — Dietitian consult eligibility rule and scope service

| Field | Value |
| ----- | ----- |
| Epic | D1 Setup |
| Portal | Dietitian |
| Type | Feature |
| Priority | P0 |
| Initial status | BLOCKED - needs a consult source from ERPNext (DIE-009/OD-1); build against a typed stub meanwhile |
| Blocked by | OD-1 (real data); OD-new-D4 not needed |
| Depends on | DIE-001, FND-001, FND-012 |
| FRD reference | Dietitian.txt Overview, 3, 3.2, 4.2, 7.1, 7.4, 8.1, 8.2, 8.7, 10.2, 12; DEVELOPMENT_PLAN 2 |

**Description** — One server-side service answering: "which patients may this dietitian see for tracking, targets and plans, and does patient X have a dietitian consult?". It is the shared guard for Diet Tracking, Macro Targets, Diet Plans and their APIs. Patients without a dietitian consult use the general RDA guide in the app and are excluded from tracking and personalised writes.

**Scope**
- In: `getEligiblePatients(dietitianId, filters)`, `assertConsultEligible(dietitianId, patientId)` throwing a typed error `CONSULT_REQUIRED`, scope = patient is in assigned clinic(s) AND dietitian in care team, consult flag from ERPNext, shared UI hook `useEligiblePatients`, shared error to label mapping, caching with short TTL and invalidation after a consult is booked.
- Out: the consult booking itself (front desk, other portal), counsellor diet-gaps view (out of portal), My Patients list (DIE-010 uses care-team scope only, not the consult rule).

**Acceptance criteria**
- AC-1 Given patient P has at least one dietitian consult (any status other than cancelled, booked or attended) and the dietitian is in P's care team in an assigned clinic, Then P is eligible. [Definition of "has had a consult" - see OD-new below.]
- AC-2 Given patient Q has no dietitian consult, Then Q is not returned by any tracking, target-patient or plan-list API and `assertConsultEligible` raises CONSULT_REQUIRED.
- AC-3 Given patient R has a consult but is in a clinic not assigned to the dietitian or lacks the dietitian in care team, Then R is not eligible (404 style not-found, no existence leak).
- AC-4 Given a write (save targets, save draft, publish) for ineligible patient, Then the API returns the error code mapped to "Book a dietitian consult first — this patient uses the general RDA guide." and persists nothing.
- AC-5 Given a direct URL `/macro-targets?patient=FXO-0099` or `/diet-plans/FXO-0099` for an ineligible patient, Then the screen shows the same blocked state (not the patient data) and no write controls are enabled.
- AC-6 Given the clinic books a consult for Q, When the dietitian reloads, Then Q becomes eligible within the cache TTL (max 60 s) or immediately after manual refresh.
- AC-7 Given every eligibility check, Then the decision is made on the server using the session's dietitian id, never from client-supplied flags.
- Open question: does a *booked but not yet attended* first consult count as "had a dietitian consult"? FRD says "have had"; propose: booked or attended counts, cancelled does not. Raise as **OD-new-D6** for BA confirmation (default = booked or attended).

**Checklist**
- [ ] Dev: service, error type, hook
- [ ] Labels
- [ ] Authorization: role + clinic + care team + consult, server-side
- [ ] Audit: denied write attempts audited (FND-015)
- [ ] Notifications: N/A
- [ ] API adapter: consult list contract (stub until OD-1)
- [ ] Accessibility: blocked state announced via role=alert
- [ ] Responsive: N/A (service); blocked-state banner responsive
- [ ] Tests written
- [ ] Docs: rule documented in module header

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_CONSULT_REQUIRED_ERROR | Book a dietitian consult first — this patient uses the general RDA guide. | Blocked save/publish/direct URL (owned here, reused by DIE-013/016/019/024) |
| DIET_PATIENT_NOT_AVAILABLE_ERROR | This patient is not available to you. | Not in scope/not found state |
| existing: ERR_FORBIDDEN, ERR_NOT_FOUND | — | generic errors |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-002-01 | Unit | P0 | Patient FXO-0001 consult booked, care team includes Dietitian D1, clinic A assigned | eligible(D1, FXO-0001) | true | AC-1 |
| TC-DIE-002-02 | Unit | P0 | FXO-0002 no consult | eligible; assert | false; throws CONSULT_REQUIRED | AC-2 |
| TC-DIE-002-03 | Authz | P0 | FXO-0003 consult but clinic C not assigned | GET tracking list and GET /patients/FXO-0003 targets | Not in list; direct fetch returns not-found, no data | AC-3 |
| TC-DIE-002-04 | API | P0 | FXO-0002 | POST save targets | Rejected with CONSULT_REQUIRED; DB unchanged | AC-4 |
| TC-DIE-002-05 | E2E | P1 | FXO-0002 | Open /diet-plans/FXO-0002 directly | Blocked message shown; Publish and Save disabled | AC-5 |
| TC-DIE-002-06 | API | P2 | FXO-0002 gets consult | Wait for TTL / refresh | Becomes eligible | AC-6 |
| TC-DIE-002-07 | Authz | P0 | Client sends `hasConsult=true` in payload for FXO-0002 | POST | Ignored; still rejected | AC-7 |
| TC-DIE-002-08 | Unit | P1 | Consult status cancelled only | eligible | false (default OD-new-D6) | AC-1 |
| TC-DIE-002-LBL | Component | P1 | keys above | Label check | Pass | all |

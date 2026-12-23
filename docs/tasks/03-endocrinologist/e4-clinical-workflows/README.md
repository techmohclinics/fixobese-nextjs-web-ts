# Epic: E4 Clinical workflows

Module: Endocrinologist Portal


Goal: the remaining Clinical menu (Consultations, Wellbeing flags, Referrals), notifications, the ERPNext adapters for the whole portal, the permission matrix with negative tests and the end-to-end journey suite.
Order: END-024..END-027 (independent, adapters stubbed) -> END-028 -> END-029 as contracts arrive -> END-030 -> END-031.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [END-024](END-024-consultations-for-endocrinologist.md) | Consultations for Endocrinologist | P1 | READY FOR REVIEW | none | SHR-010 (consultations list), END-001, END-009 | 8 | 9 |
| [END-025](END-025-wellbeing-flags-list.md) | Wellbeing flags list | P1 | READY FOR REVIEW | OD-1 (flags endpoint), OD-new-4 (flag creation owner) | END-001, END-029, SHR-006 | 9 | 10 |
| [END-026](END-026-flag-actions.md) | Flag actions | P1 | READY FOR REVIEW | OD-1 (action endpoint; effect on admin Flags queue) | END-025, END-029 | 9 | 10 |
| [END-027](END-027-referrals.md) | Referrals | P1 | READY FOR REVIEW | OD-11 (referral destinations, calendar unlock, patient push contract), OD-1 | END-001, END-029, SHR-004 (OASIS data) | 10 | 12 |
| [END-028](END-028-endocrinologist-notifications.md) | Endocrinologist notifications | P1 | WAITING EXTERNAL | OD-1 (notification feed contract, event types, deep-link targets) | FND-014 (notification panel and bell), END-001, END-009, END | 8 | 9 |
| [END-029](END-029-endocrinologist-erpnext-adapters.md) | Endocrinologist ERPNext adapters | P0 | READY FOR REVIEW | OD-1 (endpoint contracts and error envelope); OD-9; OD-11 | FND-001 (API client), FND-004, SHR-011 | 11 | 11 |
| [END-030](END-030-endocrinologist-permission-matrix-and-negative-a.md) | Endocrinologist permission matrix and negative-action tests | P0 | READY FOR REVIEW | none (runs against stubs and later the sandbox) | END-001..END-028 as they land | 9 | 18 |
| [END-031](END-031-endocrinologist-end-to-end-journey-suite.md) | Endocrinologist end-to-end journey suite | P0 | BACKLOG | Feature tasks and a sandbox with deterministic clock and OTP fixtures | END-030 and all feature tasks; FND-007..FND-012 | 5 | 13 |
<!-- TASK_TABLE:END -->

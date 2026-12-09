# Epic: T7

Module: Personal Trainer Portal


**Goal:** wire the existing availability screens, deliver the trainer notification matrix, isolate all ERPNext calls behind adapters, and prove permissions and journeys end to end.
**Order:** TRN-030 (contract) in parallel with the others; TRN-028, TRN-029, then TRN-031 and TRN-032 last.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [TRN-028](TRN-028-weekly-availability-and-session-dates-links.md) | Weekly availability and Session dates links | P2 | WAITING EXTERNAL | OD-10 | TRN-001, TRN-005 | 5 | 6 |
| [TRN-029](TRN-029-trainer-notifications-matrix.md) | Trainer notifications matrix | P1 | WAITING EXTERNAL | OD-9, OD-11 | FND-014, TRN-030 | 9 | 10 |
| [TRN-030](TRN-030-trainer-erpnext-adapters.md) | Trainer ERPNext adapters | P0 | WAITING EXTERNAL | OD-1 | FND-001 | 7 | 9 |
| [TRN-031](TRN-031-trainer-permission-matrix-and-negative-tests.md) | Trainer permission matrix and negative tests | P0 | BACKLOG | none | TRN-002 and the feature tasks it covers | 10 | 11 |
| [TRN-032](TRN-032-trainer-end-to-end-journey-suite.md) | Trainer end-to-end journey suite | P0 | BACKLOG | all TRN feature tasks | TRN-001..TRN-031 | 10 | 11 |
<!-- TASK_TABLE:END -->

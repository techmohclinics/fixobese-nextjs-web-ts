# Epic: T6 Marking

Module: Personal Trainer Portal


**Goal:** the trainer marks exercises done set by set on a phone, tablet or laptop, with rules identical to what the patient app promises (one marking per exercise per date, trainer replaces patient, history kept, undo, back-dated window).
**Order:** TRN-027 (rules library, can start immediately) → TRN-023 → TRN-024 → TRN-025 / TRN-026.

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [TRN-023](TRN-023-marking-screen-layout-and-set-table.md) | Marking screen layout and set table | P0 | IN PROGRESS | none | TRN-002, TRN-027, TRN-030 | 12 | 18 |
| [TRN-024](TRN-024-mark-all-as-planned-and-save-as-marked.md) | Mark all as planned and Save as marked | P0 | IN PROGRESS | none (adapter stub); real data needs OD-1 | TRN-023, TRN-027, TRN-029, TRN-030, FND-015, FND-017 | 13 | 14 |
| [TRN-025](TRN-025-undo-trainer-marking.md) | Undo trainer marking | P0 | IN PROGRESS | OD-6, OD-8 | TRN-024, TRN-030 | 9 | 12 |
| [TRN-026](TRN-026-other-dates-back-dated-marking-window.md) | Other dates (back-dated marking window) | P1 | IN PROGRESS | OD-8 | TRN-023, TRN-030 | 9 | 11 |
| [TRN-027](TRN-027-marking-data-rules-and-progress-calculations-lib.md) | Marking data rules and progress calculations library | P0 | IN PROGRESS | none | none | 8 | 17 |
<!-- TASK_TABLE:END -->

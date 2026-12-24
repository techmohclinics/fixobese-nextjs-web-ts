# Epic: T5 Plan builder

Module: Personal Trainer Portal


**Goal:** the trainer creates, previews, publishes, edits, ends and extends a multi-week plan exactly as the patient will see it ("Check your exercise plan"). A plan is weeks x seven days; each day is a rest day or a focus plus exercises.
**Order:** TRN-014 → TRN-015 → TRN-016 → TRN-017 → TRN-018 → TRN-019 → TRN-020 → TRN-021 → TRN-022. The builder is one page `/plans/{planId|new}` made of these tasks; shared state lives in one plan-draft store with autosave-to-draft disabled (drafts are saved only by Save draft; leaving with unsaved changes asks for confirmation).

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [TRN-014](TRN-014-plan-details-form.md) | Plan details form | P0 | IN PROGRESS | OD-8 (value only) | TRN-002, TRN-030, FND-017 | 10 | 18 |
| [TRN-015](TRN-015-weeks-and-days.md) | Weeks and days | P0 | IN PROGRESS | OD-8 (focus master list) | TRN-014, TRN-030 | 8 | 12 |
| [TRN-016](TRN-016-add-exercises-picker.md) | Add exercises picker | P0 | IN PROGRESS | none | TRN-015, TRN-012, TRN-013 | 9 | 10 |
| [TRN-017](TRN-017-exercise-row-fields-and-tracking-rules.md) | Exercise row fields and tracking rules | P0 | IN PROGRESS | none | TRN-016 | 11 | 14 |
| [TRN-018](TRN-018-copy-and-reuse.md) | Copy and reuse | P1 | IN PROGRESS | none | TRN-017 | 9 | 12 |
| [TRN-019](TRN-019-draft-preview-and-publish.md) | Draft, Preview and Publish | P0 | IN PROGRESS | none (push delivery contract: TRN-029) | TRN-017, TRN-029, TRN-030, FND-015, FND-017 | 10 | 14 |
| [TRN-020](TRN-020-edit-published-plan.md) | Edit published plan | P0 | IN PROGRESS | none | TRN-019, TRN-027, TRN-029, TRN-030 | 12 | 15 |
| [TRN-021](TRN-021-end-plan-and-extend-plan.md) | End plan and Extend plan | P1 | IN PROGRESS | none | TRN-019, TRN-029 | 9 | 12 |
| [TRN-022](TRN-022-admin-super-admin-edits-on-the-trainer-s-behalf.md) | Admin/Super-admin edits on the trainer's behalf | P1 | IN PROGRESS | OD-1 | TRN-020, TRN-005, TRN-029 | 7 | 8 |
<!-- TASK_TABLE:END -->

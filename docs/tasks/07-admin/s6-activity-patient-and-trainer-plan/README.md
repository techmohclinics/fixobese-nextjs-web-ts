# Epic: S6 Patient activity, trainer and plan on behalf

Module: Admin / Support Portal

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [ADM-080](ADM-080-activity-tab-on-patient-details-trainer-card-and.md) | Activity tab on patient details: trainer card and assignment status | P1 | READY FOR REVIEW | none (plan, last 7 days and last activity are ADM-081 and ADM-083, WAITING EXTER | SHR-002, SHR-011, ADM-050 | 7 | 7 |
| [ADM-081](ADM-081-activity-tab-header-plan-status-badge-last-7-days-and.md) | Activity tab header: plan status badge, last 7 days and last activity | P1 | WAITING EXTERNAL | ERP B19 to B28 (workout plans and exercise logs not built); settings values from | ADM-080, TRN-009, TRN-030 | 7 | 8 |
| [ADM-082](ADM-082-assign-or-change-personal-trainer-dialog.md) | Assign or change personal trainer dialog | P0 | READY FOR REVIEW | none ('End the current plan today' needs ERP B2x plan end; see AC-4) | ADM-080, SHR-003, ADM-050 | 8 | 9 |
| [ADM-083](ADM-083-admin-activity-tab-day-view-exercise-log-and-week.md) | Admin Activity tab: day view, exercise log and week summary | P1 | WAITING EXTERNAL | ERP B19 to B28 (workout plans, exercises, exercise logs); OD-8 (settings) | ADM-080, END-011, TRN-008, TRN-011, TRN-027, TRN-030 | 9 | 10 |
| [ADM-084](ADM-084-admin-activity-tab-trainer-plan-view-past-plans-and.md) | Admin Activity tab: trainer plan view, past plans and personal plan | P1 | READY FOR REVIEW | ERP B19 to B28 | ADM-081, END-011, TRN-009, TRN-010, TRN-030 | 9 | 10 |
| [ADM-085](ADM-085-create-or-edit-a-trainer-plan-on-the-trainer-s-behalf.md) | Create or edit a trainer plan on the trainer's behalf | P1 | WAITING EXTERNAL | ERP B21 (plan editing and editor attribution not built); contract OD-1 | ADM-084, TRN-014, TRN-019, TRN-020, TRN-022, ADM-082 | 8 | 9 |
| [ADM-086](ADM-086-end-a-plan-with-a-reason-and-extend-a-plan.md) | End a plan with a reason and extend a plan | P1 | READY FOR REVIEW | ERP B19 to B28 (plan end and extend) | ADM-084, TRN-021 | 7 | 7 |
| [ADM-087](ADM-087-patients-list-activity-plan-column-and-filter-admin.md) | Patients list: Activity plan column and filter (Admin) | P2 | WAITING EXTERNAL | ERP B19 to B28; patient.patients has no activity-plan data or filter (chips are  | SHR-001, ADM-081 | 7 | 8 |
| [ADM-088](ADM-088-personal-trainer-session-requests-queue.md) | Personal trainer session requests queue | P1 | READY FOR REVIEW | ERP B29 (session-request queue not built) | FND-014, ADM-081, SHR-011 | 7 | 8 |
| [ADM-089](ADM-089-session-request-actions-book-session-mark-contacted.md) | Session request actions: book session, mark contacted, close with note | P1 | READY FOR REVIEW | ERP B29; Session dates screen specs E1/E2 missing (OD-10) | ADM-088, TRN-028 | 7 | 8 |
| [ADM-090](ADM-090-personal-trainers-screen-specification-spike-and.md) | Personal trainers screen: specification spike and trainer list | P2 | WAITING EXTERNAL | BA: screen 'Personal trainers' (existing agreed design) is not described in the  | ADM-082, TRN-028 | 5 | 5 |
| [ADM-091](ADM-091-activity-alerts-for-admin-ending-soon-finished.md) | Activity alerts for Admin: ending soon, finished, inactivity and audit view | P2 | WAITING EXTERNAL | OD-9 (owner of scheduled pushes and alerts); ERP B19 to B28; wellbeing/flag endp | FND-014, ADM-087, ADM-088, ADM-096 | 7 | 8 |
<!-- TASK_TABLE:END -->

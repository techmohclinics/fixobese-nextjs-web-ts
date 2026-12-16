# 07 — Admin / Support Portal (ADM)

Source of truth: the six Admin FRDs in `D:\fixobese\BA Docs` (Admin & Super-admin Portal, Home/Profile/Settings, Appointment Booking, Activity & Exercise, Medicines & Dose Titration, Records & Food) and the ERP guide of 2026-12-14 (`web-portal-api-guide.md`, summarised in [ERP-ENDPOINTS.md](../ERP-ENDPOINTS.md) and [ERP-API-IMPACT.md](../ERP-API-IMPACT.md)). Conventions, statuses, template, label rules and test-case IDs: `../00-README.md`.

## Decisions that apply to every ADM task

- **No Super-admin in this portal (decision 2026-12-15):** the Super-admin (`FX Business Admin`) uses the ERP's own portal. `FX Business Admin` alone gives no access here, there is no Administration menu group, no "All clinics" context, and every Super-admin-only screen is CANCELLED (ADM-042 to 047, 075, 106 to 108, 110, 125 to 127, 136 to 138). Where a screen was shared with Admin / Support, only the Admin part is built.
- **Who uses it:** staff whose roles are only `FX Clinic Admin` ("Admin / Support") or `FX Counsellor`, (navy theme, Figma "Admin home"; start page `/home`). An Endocrinologist who also holds an admin role gets ONE menu: the Endocrinologist items first, then the admin items their capabilities allow (decision 2026-12-15, option B) and gets the admin items from capabilities.
- **Capability-driven:** menus, routes and buttons come from `me.capabilities` (65 codes, ERP guide appendix), never from role names. A missing capability hides the item and the server refuses the call.
- **Reuse, do not rebuild:** patient list, patient details tabs, records viewer, medicines tab, consultations, masters framework come from FND-* and SHR-*. ADM tasks specify only what is different for Admin.
- **Labels:** keys use the prefix `ADMIN_`; the UI says Dietitian and Personal trainer, never Nutritionist or Gym coach.
- **ERP gaps:** work the ERP has not built (packages, workout plans, exercises, nutrition, flags, referrals, free slots, records rename/move/delete, session-request queue, several settings) stays WAITING EXTERNAL with the missing ERP task id.
- **FRD versus ERP:** where they differ the ERP guide wins and the task says so.

## Epics

| Folder | Area |
| ------ | ---- |
| a1 to a8 | Today dashboard, roles and access, patients and add patient, patient-details admin cards, onboarding assessment record, first consult link, profile and settings tab, patient requests |
| s1 to s8 | Appointments, booking, counselling and call-backs, online links and schedules, packages, activity and trainer, activity masters and settings, quality suites |
| m1 to m8 | Medicines, prescription masters and settings, records, lab and body composition, records masters, food log and nutrition, nutrition settings, diet gaps |

<!-- EPIC_TABLE:START -->
## Epics and tasks in this module

| Epic | Tasks | Test cases | Status mix |
| ---- | ----- | ---------- | ---------- |
| [A1 Today and home](a1-today-and-home/README.md) | 4 | 32 | 1 BACKLOG · 1 TO DO · 2 READY FOR REVIEW |
| [A10 Super-admin settings: privacy, terms, clinics, care team, staff](a10-super-admin-settings/README.md) | 6 | 51 | 6 CANCELLED |
| [A11 Admin notifications and audit](a11-notifications-and-audit/README.md) | 2 | 15 | 2 TO DO |
| [A2 Roles, capabilities and portal access](a2-roles-and-portal-access/README.md) | 4 | 29 | 1 BACKLOG · 1 TO DO · 2 READY FOR REVIEW |
| [A3 Patients list extras and Add patient](a3-patients-and-add-patient/README.md) | 6 | 52 | 1 TO DO · 5 READY FOR REVIEW |
| [A4 Patient details: admin cards and actions](a4-patient-details-admin-cards/README.md) | 5 | 35 | 2 TO DO · 3 READY FOR REVIEW |
| [A5 Onboarding assessment record (OASIS, 7 steps)](a5-onboarding-assessment-record/README.md) | 9 | 64 | 1 TO DO · 8 READY FOR REVIEW |
| [A6 First consults link to onboarding](a6-first-consults-link/README.md) | 1 | 7 | 1 WAITING EXTERNAL |
| [A7 Patient details: Profile & settings tab](a7-profile-and-settings-tab/README.md) | 6 | 46 | 2 WAITING EXTERNAL · 4 READY FOR REVIEW |
| [A8 Patient requests (data rights, grievances, deletion)](a8-patient-requests/README.md) | 3 | 24 | 3 WAITING EXTERNAL |
| [A9 Clinic details, reminders and patient content](a9-clinic-and-content-settings/README.md) | 4 | 33 | 4 WAITING EXTERNAL |
| [Patient medicines (Admin view)](m1-patient-medicines-admin/README.md) | 5 | 33 | 1 BACKLOG · 2 WAITING EXTERNAL · 2 READY FOR REVIEW |
| [Prescription masters and medication settings](m2-prescription-masters-and-settings/README.md) | 6 | 38 | 1 BACKLOG · 1 WAITING EXTERNAL · 4 CANCELLED |
| [Patient records and documents (Admin)](m3-patient-records-admin/README.md) | 12 | 90 | 3 BACKLOG · 6 WAITING EXTERNAL · 3 READY FOR REVIEW |
| [Lab values and body composition entry (Admin)](m4-lab-and-body-composition-entry/README.md) | 2 | 16 | 1 BACKLOG · 1 READY FOR REVIEW |
| [Records masters and upload settings](m5-records-masters-and-upload-settings/README.md) | 3 | 24 | 3 CANCELLED |
| [Food log and nutrition (Admin)](m6-food-log-and-nutrition-admin/README.md) | 9 | 66 | 1 BACKLOG · 1 TO DO · 1 WAITING EXTERNAL · 6 READY FOR REVIEW |
| [Nutrition settings (meal slots and photo scan)](m7-nutrition-settings/README.md) | 3 | 25 | 3 CANCELLED |
| [Diet gaps monthly view](m8-diet-gaps-monthly/README.md) | 1 | 5 | 1 BACKLOG |
| [S1 Appointments list and details](s1-appointments-list-and-details/README.md) | 7 | 56 | 7 READY FOR REVIEW |
| [S2 Book, change and cancel](s2-book-change-cancel/README.md) | 9 | 82 | 4 TO DO · 2 WAITING EXTERNAL · 3 READY FOR REVIEW |
| [S3 Counselling sessions and call-backs](s3-counselling-and-call-backs/README.md) | 6 | 54 | 2 WAITING EXTERNAL · 4 READY FOR REVIEW |
| [S4 Online visit links, practitioner schedules and booking rules](s4-online-links-schedules-rules/README.md) | 4 | 30 | 2 WAITING EXTERNAL · 1 READY FOR REVIEW · 1 CANCELLED |
| [S5 Packages and visits left](s5-packages-and-visits-left/README.md) | 4 | 32 | 2 WAITING EXTERNAL · 2 READY FOR REVIEW |
| [S6 Patient activity, trainer and plan on behalf](s6-activity-patient-and-trainer-plan/README.md) | 12 | 97 | 1 TO DO · 10 WAITING EXTERNAL · 1 READY FOR REVIEW |
| [S7 Activity masters and settings](s7-activity-masters-and-settings/README.md) | 5 | 43 | 5 WAITING EXTERNAL |
| [S8 Scheduling and activity quality suites](s8-scheduling-activity-quality/README.md) | 3 | 24 | 3 BACKLOG |
<!-- EPIC_TABLE:END -->

# Dietitian permission matrix (DIE-029)

What the Dietitian can and cannot do, and which automated test proves it. The ERP decides what each capability allows and which patients it reaches; the portal adds the screens and menu items, passes the ERP's refusals on as a generic 403 or 404 (never the ERP's wording, never a success), and makes "not yours" look like "does not exist".

Capabilities of the role (ERP guide v5 appendix, by default): `prescription.view`, `lab_value.view`, `care_team.view`, `food_log.view`, `macro_target.edit`, `diet_plan.edit`, `diet_plan.publish`, `masters.diet_templates`, `patient.view`, `wellbeing.view`, `document.view`, `assessment.view`, `assessment.view_result`, `comment.view`, `comment.add`, `consultation.mark_attended`, `appointment.view`.

| Area | View | Create | Update | Delete | Proved by |
| ---- | ---- | ------ | ------ | ------ | --------- |
| Patients in the care team (details, records, assessment, labs, wellbeing, adherence, food logs) | Yes | — | — | — | TC-DIE-029-05 (not yours = unknown id) |
| Prescriptions | View only | No | No | No | TC-DIE-029-01 (issue refused) |
| Comments | Yes | Yes | No | No | TC-DIE-029-02 |
| Macro targets | Yes | Yes (consult patients) | Yes (new record) | No | TC-DIE-029-02, 05 |
| Diet plans | Yes | Yes (consult patients) | Yes (draft, copy, publish, new version) | No (no delete route) | TC-DIE-029-02, 05, 09 |
| Diet templates | Yes | Yes | Yes | Yes | TC-DIE-029-02 |
| Consultation status | Own visits | — | Mark attended; no undo | — | TC-DIE-029-02, 06 |
| Patient admin (add, demographics, status, care team) | — | No | No | No | TC-DIE-029-01 |
| Scheduling (book, meeting link, callbacks) | — | No | No | No | TC-DIE-029-01 |
| Patient data entry (assessment, readings) | — | No | No | No | TC-DIE-029-01 |
| Other masters, referrals, flags, trainer plans | No | No | No | No | TC-DIE-029-01, 04 |
| Finance, payment, billing, packages | Absent from the menu | No | No | No | TC-DIE-029-08 |

Tests: `src/lib/dietitian-permissions.test.ts` (10 tests). The per-route access rows are in `src/lib/authz/route-matrix.ts`, and the care-team scope tests are in `src/lib/shared-scope.test.ts` (TC-SHR-012-02, 07).

Not proved by the portal (the ERP's to enforce and audit): which patients are in scope for a given dietitian, the consult rule on targets and plans, deactivation of a user, and the audit rows for denied writes (AC-7).

# ERP guide update: what it changes (2026-12-14)

> Guide v2 (2026-12-15) is covered in [ERP-API-V2-IMPACT.md](ERP-API-V2-IMPACT.md). The "Still not available" list below is out of date: see that file.

Source: `D:\fixobese\ERP API Docs\web-portal-api-guide.md` (checked against common-dev `e5723a3`). Endpoint-by-endpoint reference: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md). Open questions are in [PENDING.md](PENDING.md) sections 1 and 2.

## What is now unblocked

| Task | Was | Now | Why |
| ---- | --- | --- | --- |
| SHR-011 shared adapters | WAITING EXTERNAL | TO DO | patients, overview, scheduling, medicines, records, assessment, prescriptions endpoints are documented |
| END-019 issue prescription | WAITING EXTERNAL | TO DO | `portal.prescriptions.issue` (clinical sign-off still open) |
| END-020 prescription PDF | WAITING EXTERNAL | TO DO | `portal.prescriptions.pdf` |
| END-029 Endocrinologist adapters | WAITING EXTERNAL | TO DO | most endpoints exist; missing ones are gated |
| TRN-003 trainer sign-in | WAITING EXTERNAL | TO DO | role id `FX Gym Trainer` confirmed, same login flow |

Masters endpoints now exist for END-003 to END-007 and DIE-026/027 (notes added to those tasks; their status is unchanged because they depend on END-002/END-029 or DIE-014).

## Still not available (tasks stay WAITING EXTERNAL or BLOCKED)

Packages (END-012), body-fat/muscle readings (END-010), wellbeing flags (END-025/026), referrals (END-027), nutrition and diet plans (DIE-009, DIE-025 and the DIE-015 to DIE-024 chain), all workout-plan, exercise-log and trainer-queue work (TRN-005, 014, 015, 022, 025, 026, 030), health data and comments (SHR-007 comments part).

## What changes in work already done

- Menus must come from `me.capabilities`, not role names (FND-006/FND-012 follow-up).
- `me.clinics[]` also has `code` and `is_live`; roles have `scope_type` (`all_clinics`, `linked_clinics`, `care_team`, `assigned_patients`).
- Password limit is 512 characters, not 128: our four routes were wrong and are fixed.
- One refresh at a time, other calls wait; a repeat within 60 s returns the same pair (our `staffCall` already refreshes once and retries).
- The notifications panel (FND-014) can now use the real `portal.notifications.list` / `mark_read` (cursor paging, `unread_count`).
- File upload (FND-016): `files.init_upload`, then PUT to `upload_url` with the returned headers and no Authorization, then `files.complete`; signed links last 300 s and are never stored.

## Questions to take to the ERP team / BA

See PENDING.md section 1 (capability catalogue, multi-role users, admin-only roles, readings endpoint, rate limits, `SLOT_TAKEN` causes, notification event types, OpenAPI files) and section 2 (no free-slot list, 18+ rule, WhatsApp consent tri-state).

## Suggested order

1. **FND-014**: switch the notification panel to the real endpoints (small, exact contract).
2. **SHR-011** (ERP adapter for patients, overview, scheduling, medicines), then **SHR-001** (My Patients) and **SHR-002** (patient details shell). These serve all three portals.
3. In parallel, **END-023** (pure calculation tests, no API needed) and **END-002 then END-006/END-003/END-004/END-005/END-007** (masters, all endpoints exist), plus **DIE-026**.
4. Then **SHR-003 to SHR-010** on top of the shell, then **END-013 to END-019** (prescribe).
5. Hold: Dietitian diet-plan chain and all Trainer plan work until the ERP builds them.

## Update 2026-12-14 (answers from the team and the revised guide)

- **Admin / Support portal is in this build.** Staff whose roles are only `FX Clinic Admin`, or `FX Counsellor` open the admin menu (start page `/home`; the Super-admin has no access here) (navy theme, menu from the Figma "Admin home"). Foundation done: role mapping, `admin` portal role, shell menu, guard, proxy, placeholder home. The screens need an ADM epic written from the six Admin FRDs in `D:ixobese\BA Docs`.
- **Endocrinologist with admin rights** uses the Endocrinologist portal; `portalRolesOf` drops `admin` in that case. The extra admin menu items must come from `me.capabilities` (tracked in PENDING.md).
- **Several roles:** the most specific portal opens first (Endocrinologist, then Admin, then Dietitian, then Personal trainer).
- **One shared sign-in page:** the portal is now chosen from the person's roles. Before, the page assumed Endocrinologist, so a Dietitian or Gym Trainer would have been refused. Fixed.
- A stray `console.log("data", data)` in the sign-in route printed the ERP sign-in answer (tokens) to the server log; removed.
- Appendix of 65 capability codes, rate-limit rule, notification feed titles and the OpenAPI file locations are now in the guide; see PENDING.md for the decisions list.

- **Admin task group written:** `07-admin/` has 140 tasks (ADM-001 to ADM-140; 52 TO DO, 22 BACKLOG, 66 WAITING EXTERNAL) and [OPEN-QUESTIONS.md](07-admin/OPEN-QUESTIONS.md).

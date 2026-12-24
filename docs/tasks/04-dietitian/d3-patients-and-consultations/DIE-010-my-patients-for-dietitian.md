# DIE-010 — My Patients for Dietitian

| Field | Value |
| ----- | ----- |
| Epic | D3 Patients and consultations |
| Portal | Dietitian |
| Type | Task |
| Priority | P1 |
| Initial status | BLOCKED (SHR-001 not finished) |
| Blocked by | SHR-001 |
| Depends on | SHR-001, DIE-002 (clinic names), DIE-001 |
| FRD reference | Dietitian.txt 4, 4.1, 4.2 |

**Description** — Configure the shared patient list for the Dietitian: scope = patients with the dietitian in the care team; role-specific subtitle with clinic and pending count; no "+ Add patient"; row click opens Patient Details with "My patients" kept active. Columns, badges, chips, empty state and footer come from SHR-001 (existing keys).

**Scope** — In: role config for SHR-001 (scope = care team, `canAdd=false`, no admin-only actions), subtitle label, pending count computation request, tests of dietitian-specific behaviour. Out: columns/badges/chips implementation (SHR-001).

**Acceptance criteria**
- AC-1 Given a Dietitian, Then only patients with that dietitian in the care team are listed (a patient in an assigned clinic without the dietitian in care team is not listed; this differs from the consult rule in DIE-002 - consult is NOT required here).
- AC-2 Given the subtitle, Then it reads "Patients assigned to you · Clinic A · Surat. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. 4 patients still pending." with the real clinic and pending count (onboarding not complete); with 1 pending the count text uses the singular defined in the label.
- AC-3 Given the Dietitian role, Then no "+ Add patient" button or admin-only action is rendered and the API rejects create calls from this role.
- AC-4 Given the user clicks a row, Then Patient Details opens at `/patients/[patientId]` and the sidebar keeps "My patients" highlighted.
- AC-5 Given filters, Then chips All (default), Onboarding pending, Onboarding complete, Active, Inactive, Flagged exist, only one active at a time (SHR-001), and the footer reads "N of M · <clinic>".
- AC-6 Given no match, Then the list shows "No patients match these filters."
- AC-7 Given a patient is removed from the care team, Then the next load no longer lists the patient and a direct URL returns not-found.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: care-team scope server-side
- [ ] Audit: N/A (read)
- [ ] Notifications: N/A
- [ ] API adapter: via SHR-011
- [ ] Accessibility: inherits SHR-001, verify
- [ ] Responsive: inherits
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_PATIENTS_SUBTITLE | Patients assigned to you · {clinic}. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. {count} patients still pending. | Subtitle |
| DIET_PATIENTS_SUBTITLE_ONE | Patients assigned to you · {clinic}. Onboarding is the 7-step assessment: steps 1–5 by the patient in the app (or filled here with them), 6–7 by the clinic. It's complete only when all 7 are done. 1 patient still pending. | Subtitle (singular) |
| existing: PATIENT_LIST_* columns, badges, chips, empty, footer, pager (SHR-001); COMMON_PAGER_* | — | List |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-010-01 | Authz | P0 | Dietitian D1 in care team of 5 patients; clinic has 8 | Open list | Exactly 5 listed | AC-1 |
| TC-DIE-010-02 | Component | P1 | Clinic A · Surat, 4 pending; then 1 pending | Render | Plural and singular subtitle exact | AC-2 |
| TC-DIE-010-03 | Authz | P0 | Dietitian | POST create patient | 403; button absent | AC-3 |
| TC-DIE-010-04 | E2E | P1 | — | Click row | Details open, My patients highlighted | AC-4 |
| TC-DIE-010-05 | E2E | P1 | Mixed data | Click Flagged then Active | Only one chip active; footer "N of M · Clinic A · Surat" | AC-5 |
| TC-DIE-010-06 | Component | P2 | Search "zzz" | Filter | "No patients match these filters." | AC-6 |
| TC-DIE-010-07 | Authz | P1 | Removed from care team | Reload; open old URL | Not listed; not-found | AC-7 |
| TC-DIE-010-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24)
- No new screen was needed: the shared My patients list (SHR-001) already gives the Dietitian the care-team scope from the ERP, the exact subtitle with the clinic and the plural/singular pending count, the filter chips, the footer and the empty text, and the page draws no Add patient button for someone without `patient.create`. New tests pin the Dietitian's subtitle (TC-DIE-010-02) and empty text (TC-DIE-010-06). The care-team scope, create refusal (TC-DIE-010-01, 03, 07) and removed-from-care-team not-found are decided by the ERP and not tested here. Not checked in a browser or against the real ERP.

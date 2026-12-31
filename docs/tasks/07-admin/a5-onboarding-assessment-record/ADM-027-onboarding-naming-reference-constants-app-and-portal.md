# ADM-027 — Onboarding naming reference constants (app and portal wording)

| Field | Value |
| ----- | ----- |
| Epic | A5 Onboarding assessment record (OASIS, 7 steps) |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-003 |
| FRD reference | FRD_Fixobese_Admin_Super_admin_Portal 9 App - Portal Naming Reference, 1.3 Onboarding Status |

**Description** — A single typed constants module and label set for the names that must be identical in the app and every portal: section names (About you, Your health, Daily habits, How you're feeling, Daily life, Clinic only, Clinic only), domain names (Body measurements & weight history; Obesity-related health conditions; Physical function, lifestyle & eating behaviours; Mental health & motivation; Quality of life impact; Body composition (Fittr report); Metabolic lab results), portal tab names ('1 About you' ... '7 Lab results'), and the profile-field mapping (app 'Tell us about yourself' = portal 'Patient details': First name, Middle name, Last name, Date of birth, Gender, Email (optional), Clinic, plus mobile). It maps ERP section numbers 1-7 to these label keys so ADM-020..025 and shared tasks do not each invent names. Conflict to record: SHR-004 uses shorter domain labels (PATIENT_OASIS_DOMAIN_*: 'Body & weight history', 'Comorbidities', 'Lifestyle & eating', 'Mental health', 'Quality of life', 'Body composition', 'Metabolic labs'); the Admin record and Review tab follow this FRD's long names, the shared read-only card keeps SHR-004's until BA decides (Open question). Also records the label-catalogue rule that FRD wording 'gym coach', 'nutritionist' appears in no label: the UI says Dietitian / Personal trainer.

**Scope** — In: constants module, label keys, section-number mapping helper, unit tests. Out: Section content (ADM-021..024).

**Acceptance criteria**
- AC-1 Given a section number 1..7, When the helper is called, Then it returns the section-name key, domain-name key and tab key defined in the FRD naming table; any other number throws.
- AC-2 Given the label catalogue, When searched, Then the keys for the 7 section names, 7 domain names and 8 tab names exist with the exact FRD values.
- AC-3 Given the module source, When linted, Then it contains no user-visible string literal (only keys).
- AC-4 Given the naming table, When compared with SHR-004's PATIENT_OASIS_DOMAIN_* keys, Then the documented difference list is in the task docs and no key value is duplicated under two keys.
- AC-5 Given the label values, When scanned, Then none contains 'Nutritionist', 'Gym coach' or 'Gym trainer'.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_OASIS_SECTION_NAME_ARIA | Section {n}: {name} | Section tab aria-label |
| ADMIN_OASIS_S6_SECTION_NAME_SHORT | Clinic only | Section 6 and 7 name (alias of ADMIN_OASIS_S6_SECTION_NAME) |
| existing: ADMIN_OASIS_S*_TAB, ADMIN_OASIS_S*_SECTION_NAME, ADMIN_OASIS_S*_DOMAIN_NAME | defined in ADM-021..024 | Reused here |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-027-01 | Unit | P1 | Numbers 1..7, 0, 8 | Call helper | Keys for 1..7; throws for 0 and 8 | AC-1 |
| TC-ADM-027-02 | Unit | P1 | Catalogue | Check keys and values | All present with exact FRD text | AC-2 |
| TC-ADM-027-03 | Unit | P2 | Source | Lint | No literals | AC-3 |
| TC-ADM-027-04 | Unit | P2 | Catalogue | Diff with SHR-004 keys | Documented list; no duplicate values | AC-4 |
| TC-ADM-027-05 | Unit | P1 | Catalogue | Scan for forbidden words | None found | AC-5 |
| TC-ADM-027-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

**Progress notes (2026-12-16)** — `src/lib/patient/oasis-naming.ts` maps ERP section numbers 1 to 7 to label keys (`oasisNaming(n)` gives section, domain and tab; any other number throws). 20 new keys `ADMIN_OASIS_S1..S7_*` hold the exact FRD wording; section 7 reuses section 6's name (Clinic only) so no value sits under two keys. Difference from SHR-004's shared card keys (`PATIENT_OASIS_DOMAIN_*`): Body measurements & weight history vs Body & weight history; Obesity-related health conditions vs Comorbidities; Physical function, lifestyle & eating behaviours vs Lifestyle & eating; Mental health & motivation vs Mental health; Quality of life impact vs Quality of life; Body composition (Fittr report) vs Body composition; Metabolic lab results vs Metabolic labs. The record screen still takes the section names from the ERP; switching it to these keys is left for when ADM-020 to ADM-025 are revisited.

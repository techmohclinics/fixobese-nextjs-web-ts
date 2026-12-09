# Dietitian Portal — Task Backlog (DIE)

Source FRDs: `Dietitian.txt` (FRD v1.1, 27 Nov 2026), `m3.txt` (Food tracking mobile FRD), `DEVELOPMENT_PLAN.md` sections 2, 3, 5.A, 6, 8, 12.2, 13.
Conventions, statuses, template, label rules and open decisions OD-1..OD-12: see `00-README.md`. Foundation tasks FND-001..019 and shared patient surfaces SHR-001..012 are written in `01-` and `02-` files and are referenced, not redefined.

Label key area for this file: `DIET_` (plus `META_DIET_*` for page metadata). Shared keys `PATIENT_*`, `CONSULT_*`, `MEDICINE_*` are owned by the SHR tasks and are written here as "existing: KEY".

## Conventions used in this file

- Proposed routes (final naming follows FND-012): `/diet-tracking` (home), `/patients`, `/patients/[patientId]`, `/consultations`, `/macro-targets`, `/diet-plans`, `/diet-plans/[patientId]`, `/diet-templates`.
- "Consult-qualified patient" = a patient who has at least one dietitian consult (DIE-002) AND has the signed-in dietitian in the care team or an assigned clinic as defined in DIE-002.
- Day status vocabulary used by DIE-004..008 (single source: DIE-008): ON_TARGET, OVER, NO_LOG. Target for a day = effective-dated target (DIE-003).
- Test types: Unit, Component, API, Authz, E2E, A11y, Manual. Priorities P0-P3.
- New open decisions raised here (not in README): **OD-new-D1** On Target count wording (FRD 3.2 says "within +/-10%", FRD 3.5 says "within +/-10% or below"); **OD-new-D2** behaviour when a consult patient has no saved target yet; **OD-new-D3** definition of "Photo Logs" and "From Plan" source fields (plan already flags it); **OD-new-D4** who owns "Meal slots" master read access and share-of-calories values for the Dietitian; **OD-new-D5** whether "Not set" plan status also covers patients with consult but no targets; **OD-new-D6** whether a booked-but-not-attended consult counts; **OD-new-D7** list display when a draft exists over a published plan; **OD-new-D8** per-day mode publish rule; **OD-new-D9** anchor of the 15-day review reminder. The full table with defaults is at the end of this file.

## Epic overview

| Epic | Goal |
| ---- | ---- |
| D1 Setup | Dietitian portal configuration (nav, profile card, labels, routes) and the single consult-eligibility rule used by every later feature. |
| D2 Diet Tracking (home) | The 7/15/30-day review of what consult patients logged against their targets: period selector, summary table, review panel, charts, daily log, calculations, ERPNext data. |
| D3 Patients and consultations | Dietitian-specific composition of the shared My Patients, Patient Details and Consultations surfaces. |
| D4 Macro targets | Set, template-fill and save effective-dated calorie/macro targets per patient; last-7-days chart and recent log. |
| D5 Diet plans | Plan list, plan header, per-day meal builder with Bon Happetee foods, totals, copy, draft/publish/versions, adapters. |
| D6 Masters and notifications | Diet templates master, dietitian notifications, permission matrix, end-to-end suite. |

## Task summary and order

| ID | Title | Initial status | Depends on | Size (days) |
| -- | ----- | -------------- | ---------- | ----------- |
| DIE-001 | Dietitian portal configuration | TO DO | FND-006, FND-007, FND-012 | 2 |
| DIE-002 | Dietitian consult eligibility rule and scope service | BLOCKED (DIE-009 for real data; stub allowed) | DIE-001, FND-001 | 3 |
| DIE-003 | Period selector and data aggregation | TO DO | DIE-002 | 3 |
| DIE-004 | Patient summary table | TO DO | DIE-003, DIE-008, FND-013 | 3 |
| DIE-005 | Patient review panel | TO DO | DIE-004 | 2 |
| DIE-006 | Trend charts | TO DO | DIE-005, FND-005 | 4 |
| DIE-007 | Daily log table | TO DO | DIE-005, DIE-008 | 2 |
| DIE-008 | Diet tracking calculations library | TO DO | none | 3 |
| DIE-009 | Diet tracking ERPNext adapters | WAITING EXTERNAL (OD-1) | FND-001 | 4 |
| DIE-010 | My Patients for Dietitian | BLOCKED (SHR-001) | SHR-001, DIE-002 | 1 |
| DIE-011 | Patient Details for Dietitian | BLOCKED (SHR-002..009) | SHR-002..009, DIE-025 (plan status) | 3 |
| DIE-012 | Consultations for Dietitian | BLOCKED (SHR-010) | SHR-010, DIE-013 | 2 |
| DIE-013 | Macro targets screen and patient selection | TO DO | DIE-002 | 2 |
| DIE-014 | Target fields and validation | TO DO | DIE-013 | 3 |
| DIE-015 | Apply template | BLOCKED (DIE-026/DIE-014) | DIE-014, DIE-026 | 2 |
| DIE-016 | Save targets | BLOCKED (DIE-014, DIE-009 contract) | DIE-014, DIE-009, FND-015, FND-017 | 3 |
| DIE-017 | Last 7 days vs target bar chart and Recent log | BLOCKED (DIE-009) | DIE-013, DIE-009, FND-005 | 2 |
| DIE-018 | Diet plans list | BLOCKED (DIE-025) | DIE-002, FND-013 | 2 |
| DIE-019 | Plan header | BLOCKED (DIE-016, DIE-025) | DIE-018, DIE-016 | 2 |
| DIE-020 | Days and meal sections | BLOCKED (DIE-019) | DIE-019 | 4 |
| DIE-021 | Add food item | BLOCKED (DIE-020, DIE-025) | DIE-020 | 5 |
| DIE-022 | Day totals and soft warning | BLOCKED (DIE-021) | DIE-021 | 2 |
| DIE-023 | Copy day / copy meal | BLOCKED (DIE-021) | DIE-021 | 2 |
| DIE-024 | Save draft, Publish and versions | BLOCKED (DIE-022, DIE-025) | DIE-022, DIE-016, FND-014, FND-015 | 5 |
| DIE-025 | Diet plan ERPNext and Bon Happetee adapters | WAITING EXTERNAL (OD-1) | FND-001 | 5 |
| DIE-026 | Diet templates master list | TO DO | FND-013, DIE-001 | 2 |
| DIE-027 | Add/edit template dialog | BLOCKED (DIE-026) | DIE-026, FND-013 | 3 |
| DIE-028 | Dietitian notifications | BLOCKED (OD-1, FND-014) | FND-014, DIE-009 | 4 |
| DIE-029 | Dietitian permission matrix and negative tests | BACKLOG | DIE-001..028 | 3 |
| DIE-030 | Dietitian end-to-end journey suite | BACKLOG | DIE-001..029 | 4 |

Recommended sequence: DIE-001, DIE-008 (parallel, no dependencies) -> DIE-002 -> DIE-003..007 (using stubbed adapters) -> DIE-013/014 -> DIE-026/027 -> DIE-015/016 -> adapters DIE-009/025 when OD-1 arrives -> DIE-017 -> DIE-018..024 -> DIE-010..012 as SHR tasks land -> DIE-028 -> DIE-029/030. This matches DEVELOPMENT_PLAN section 8 priority P4.

---

# Epic D1 — Setup

Goal: configure the shared shell for the Dietitian role without role/clinic pickers, and create the one eligibility rule ("has a dietitian consult") that every dietitian feature reuses so Tracking, Targets and Plans can never disagree.

## Ambiguities and open decisions raised in this file

| ID | Question | Default used |
| -- | -------- | ------------ |
| OD-4 | Macro target ranges are proposed defaults | Implemented as config constants (DIE-014, DIE-027) |
| OD-new-D1 | On Target count: FRD 3.2 "within +/-10%" vs 3.5 "within +/-10% or below" | Count uses +/-10% band; daily log label uses "or below" |
| OD-new-D2 | Consult patient with no saved target | Show averages only, "—" for target-based counts, status still by days logged |
| OD-new-D3 | Source and definition of Photo Logs, From Plan | Photo = log method photo; From Plan = entries logged via Diet plan / planned meals |
| OD-new-D4 | Dietitian read access to Meal slots master and shares | Read-only via DIE-025 `listMealSlots` |
| OD-new-D5 | "Not set" status for consult patients without targets | Listed as Not set |
| OD-new-D6 | Does a booked (not yet attended) consult count as "had a consult"? | Booked or attended counts, cancelled does not |
| OD-new-D7 | List status/date when a draft exists over a published plan | Status Draft, Last Published = live version date |
| OD-new-D8 | Per-day mode: must all seven days have items to publish? | Yes |
| OD-new-D9 | Anchor for "every 15 days" review reminder | Date of first dietitian consult |

<!-- EPIC_TABLE:START -->
## Epics and tasks in this module

| Epic | Tasks | Test cases | Status mix |
| ---- | ----- | ---------- | ---------- |
| [D1 Setup](d1-setup/README.md) | 2 | 20 | 1 TO DO · 1 BLOCKED |
| [D2 Diet Tracking](d2-diet-tracking/README.md) | 7 | 68 | 6 TO DO · 1 WAITING EXTERNAL |
| [D3 Patients and consultations](d3-patients-and-consultations/README.md) | 3 | 30 | 3 BLOCKED |
| [D4 Macro targets](d4-macro-targets/README.md) | 5 | 51 | 2 TO DO · 3 BLOCKED |
| [D5 Diet plans](d5-diet-plans/README.md) | 8 | 85 | 7 BLOCKED · 1 WAITING EXTERNAL |
| [D6 Masters and notifications](d6-masters-and-notifications/README.md) | 5 | 50 | 2 BACKLOG · 1 TO DO · 1 BLOCKED · 1 WAITING EXTERNAL |
<!-- EPIC_TABLE:END -->

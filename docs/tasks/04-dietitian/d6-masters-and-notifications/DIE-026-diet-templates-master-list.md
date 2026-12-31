# DIE-026 — Diet templates master list

| Field | Value |
| ----- | ----- |
| Epic | D6 Masters and notifications |
| Portal | Dietitian (shared with Admin / Super-admin) |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | none (data: OD-1 adapter; mock allowed) |
| Depends on | FND-013 (list/dialog), DIE-001 |
| FRD reference | Dietitian.txt 9, 9.1, 2.4 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Endpoints exist: `portal.masters.diet_templates/save_diet_template/delete_diet_template`. Template name: input allows 1000 characters but the rule is 60; use 60. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Page `/diet-templates` with the common list behaviour. The master is shared: the dietitian and Admin / Super-admin see and edit the same records.

**Acceptance criteria**
- AC-1 Given the page, Then the subtitle "Starting macro targets the dietitian can copy and adjust" shows and the list has columns ID (the template name), Calories (kcal), Protein (g), Carbohydrate (g), Fat (g), Fibre (g).
- AC-2 Given common behaviour (2.4), Then an ID/search filter matches the name case-insensitively as the user types, default sort "Last updated on" descending, page-size buttons 20, 100, 500, 2500 (default 20) and footer "N of M" records.
- AC-3 Given the footer note, Then it reads "Used in the dietitian's macro targets · N records" with N the total record count.
- AC-4 Given a row is clicked, Then the edit dialog opens (DIE-027); "+ Add Diet Template" opens the empty dialog.
- AC-5 Given no templates, Then the list shows "No diet templates yet."
- AC-6 Given a template created in Admin, Then it appears in this list on next load/refetch (same data).
- AC-7 Given the role is not Dietitian/Admin/Super-admin (for example Personal trainer), Then access is denied server-side.
- AC-8 Given no other master exists in the sidebar for Dietitian, Then other master routes return forbidden (also DIE-029).

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: role check on list and write APIs
- [ ] Audit: N/A for read
- [ ] Notifications: N/A
- [ ] API adapter: templates CRUD adapter (OD-1; mock first)
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TEMPLATES_TITLE | Diet templates | Page heading |
| DIET_TEMPLATES_SUBTITLE | Starting macro targets the dietitian can copy and adjust | Subtitle |
| DIET_TEMPLATES_ID_COLUMN | ID | Column |
| DIET_TEMPLATES_CALORIES_COLUMN | Calories (kcal) | Column |
| DIET_TEMPLATES_PROTEIN_COLUMN | Protein (g) | Column |
| DIET_TEMPLATES_CARBS_COLUMN | Carbohydrate (g) | Column |
| DIET_TEMPLATES_FAT_COLUMN | Fat (g) | Column |
| DIET_TEMPLATES_FIBRE_COLUMN | Fibre (g) | Column |
| DIET_TEMPLATES_ADD_BUTTON | + Add Diet Template | Button |
| DIET_TEMPLATES_FOOTER | Used in the dietitian's macro targets · {count} records | Footer note |
| DIET_TEMPLATES_EMPTY | No diet templates yet. | Empty state |
| DIET_TEMPLATES_SEARCH_PLACEHOLDER | Search by template name | Filter |
| existing: COMMON_PAGER_*, COMMON_SEARCH_* | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-026-01 | Component | P0 | 3 templates | Render | Subtitle and six columns with values | AC-1 |
| TC-DIE-026-02 | E2E | P1 | 25 records | Type "high" in search; switch page size to 100 | Filtered live, case-insensitive; "25 of 25" shown | AC-2 |
| TC-DIE-026-03 | Component | P1 | 3 records | Read footer | "Used in the dietitian's macro targets · 3 records" | AC-3 |
| TC-DIE-026-04 | E2E | P1 | — | Click row; click Add | Edit dialog prefilled; empty dialog | AC-4 |
| TC-DIE-026-05 | Component | P1 | No records | Render | "No diet templates yet." | AC-5 |
| TC-DIE-026-06 | E2E | P1 | Admin session creates "1,600 kcal balanced" | Reload dietitian list | Present | AC-6 |
| TC-DIE-026-07 | Authz | P0 | Personal trainer session | GET list API | 403 | AC-7 |
| TC-DIE-026-08 | Authz | P1 | Dietitian | Open /medicines or other master route | Forbidden | AC-8 |
| TC-DIE-026-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-28)
- Built on the master list the Admin portal already has (ADM-135), so the Dietitian and Admin see the same page and records at `/diet-templates` (flat URL). The wording now follows this card: subtitle "Starting macro targets the dietitian can copy and adjust", first column "ID" showing the template name (the separate record-ID column is hidden), "Calories (kcal)", and the empty text "No diet templates yet." Search (name, case-insensitive, as the user types), sort by Last updated (newest first), page sizes 20/100/500/2500 and the "N of M" footer come from the shared list. Refusal for the Personal trainer and the other masters for the Dietitian is already covered by the permission tests (`dietitian-permissions.test.ts`, route matrix). Tests TC-DIE-026-01 to 03.
- Deviations: the footer reads "3 of 3 · Used in the dietitian's macro targets" (the shared list footer with a note) rather than "... · 3 records"; the add button stays "Add template" (not "+ Add Diet Template") and the search placeholder is the shared "Search by ID or name". Admin sees the same wording now. Not built: browser check of AC-6 (a template added in Admin shows for the dietitian), which is the same data, not separately tested here.
- Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

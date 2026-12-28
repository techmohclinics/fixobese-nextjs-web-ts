# DIE-027 — Add/edit template dialog

| Field | Value |
| ----- | ----- |
| Epic | D6 Masters and notifications |
| Portal | Dietitian (shared with Admin / Super-admin) |
| Type | Feature |
| Priority | P1 |
| Initial status | IN PROGRESS |
| Blocked by | DIE-026 |
| Depends on | DIE-026, DIE-014 (shared validation schema), FND-013, FND-015 |
| FRD reference | Dietitian.txt 9.2, 2.4 |

**ERP guide update (2026-12-14, `web-portal-api-guide.md`)** — Endpoints exist (see DIE-026). Unblocked on the API side. Endpoint detail: [ERP-ENDPOINTS.md](ERP-ENDPOINTS.md).

**Description** — Centred dialog with title, close icon, footer Delete (left, edit only), Cancel and Save (right); name plus the five values with the same ranges as macro targets.

**Acceptance criteria**
- AC-1 Given the dialog, Then fields are Template (name), Calories (kcal), Protein (g), Carbohydrate (g), Fat (g), Fibre (g), all mandatory (red asterisk).
- AC-2 Given name, Then mandatory, max 60 characters (60 accepted, 61 rejected), unique case-insensitively ("A record with this name already exists." for duplicate "1,600 kcal balanced" vs "1,600 KCAL BALANCED"); editing a template keeping its own name is allowed.
- AC-3 Given values, Then ranges equal DIE-014 (Calories 800–4000, Protein 20–300, Carbohydrate 20–500, Fat 10–200, Fibre 5–80, whole numbers) via the shared schema; errors show inline and the dialog stays open.
- AC-4 Given Save succeeds, Then the dialog closes, the list refreshes, the template appears immediately in the Macro targets Apply-template dropdown and in the Admin / Super-admin Diet templates list, and the creation/update is logged under the dietitian's name (audit: user, role, action, record, timestamp).
- AC-5 Given the macro-mismatch soft warning (DIE-014), Then it is not applied to templates (FRD defines it only for patient targets) - not shown.
- AC-6 Given Delete (edit mode only), Then a confirmation appears; confirming deletes the template; saved patient targets are unchanged (targets store values, not template references). Whether an in-use template is archived instead of deleted follows OD-3 (default: templates are not referenced by saved targets, so delete is allowed).
- AC-7 Given Cancel or the close icon, Then the dialog closes without saving; with unsaved edits a discard confirmation shows.
- AC-8 Given double click on Save, Then one record results; concurrent edit conflict shows "This record was changed by someone else. Reload to see the latest."
- AC-9 Given the API rejects as duplicate (race), Then the same inline duplicate message shows.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization: Dietitian, Admin, Super-admin only
- [ ] Audit: create, update, delete
- [ ] Notifications: N/A
- [ ] API adapter: templates CRUD (OD-1)
- [ ] Accessibility: dialog focus trap, Esc closes, errors linked
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| DIET_TEMPLATE_DIALOG_ADD_TITLE | Add Diet Template | Dialog title |
| DIET_TEMPLATE_DIALOG_EDIT_TITLE | Edit Diet Template | Dialog title |
| DIET_TEMPLATE_NAME_LABEL | Template | Field |
| DIET_TEMPLATE_NAME_PLACEHOLDER | e.g. 1,600 kcal balanced | Placeholder |
| DIET_TEMPLATE_NAME_REQUIRED_ERROR | This field is required. | Validation (existing alias: DIET_TARGETS_REQUIRED_ERROR may be reused) |
| DIET_TEMPLATE_NAME_TOO_LONG_ERROR | Template name can be at most 60 characters. | Validation |
| DIET_TEMPLATE_NAME_DUPLICATE_ERROR | A record with this name already exists. | Validation |
| DIET_TEMPLATE_DELETE_CONFIRM_TITLE | Delete this template? | Confirm title |
| DIET_TEMPLATE_DELETE_CONFIRM_BODY | Targets already saved for patients will not change. | Confirm body |
| DIET_TEMPLATE_CONFLICT_ERROR | This record was changed by someone else. Reload to see the latest. | Conflict |
| DIET_TEMPLATE_SAVED_TOAST | Diet template saved. | Toast |
| DIET_TEMPLATE_DELETED_TOAST | Diet template deleted. | Toast |
| existing: DIET_TARGETS_CALORIES_LABEL.. (units via DIET_TEMPLATES_*_COLUMN), DIET_TARGETS_RANGE_ERROR, DIET_TARGETS_WHOLE_NUMBER_ERROR, COMMON_BUTTON_SAVE, COMMON_BUTTON_CANCEL, COMMON_BUTTON_DELETE, COMMON_BUTTON_CLOSE | — | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-DIE-027-01 | Component | P0 | Open Add | Inspect | Six fields with asterisks; no Delete button | AC-1 |
| TC-DIE-027-02 | Unit | P0 | Name lengths 0, 60, 61; duplicate "1,600 KCAL BALANCED" | Validate | Required; OK; too long; "A record with this name already exists." | AC-2 |
| TC-DIE-027-03 | Unit | P0 | Boundaries per field (800/4000/799/4001 etc.) | Validate | Same results as TC-DIE-014-02 | AC-3 |
| TC-DIE-027-04 | E2E | P0 | Add "1,600 kcal balanced" 1600/90/200/55/25 | Save; open Macro targets dropdown; open Admin list | Present in both immediately; audit row with dietitian's name | AC-4 |
| TC-DIE-027-05 | Component | P2 | Mismatching macros (calories 1600, P 20 C 20 F 10) | Save | Saved without warning | AC-5 |
| TC-DIE-027-06 | E2E | P0 | Template used earlier for FXO-0042 targets | Delete, confirm | Template gone; FXO-0042 saved targets unchanged | AC-6 |
| TC-DIE-027-07 | E2E | P1 | Edit dialog changed | Click close icon; Cancel | Discard confirmation; nothing saved | AC-7 |
| TC-DIE-027-08 | API | P1 | Double submit; two sessions edit | Save | One record; conflict message | AC-8 |
| TC-DIE-027-09 | API | P1 | Parallel creates same name | Save both | One succeeds; other gets duplicate message | AC-9 |
| TC-DIE-027-10 | Authz | P0 | Personal trainer | POST/DELETE | 403 | AC-4,6 |
| TC-DIE-027-LBL | Component | P1 | keys | Label check | Pass | all |

## Progress (2026-12-24)
- ERP confirmed (guide v5): `masters.diet_templates`, `save_diet_template` and `delete_diet_template` exist for the Dietitian, with the FRD's own messages (name required, 60 characters, duplicate ignoring case, the five ranges, whole numbers) and a `modified` check that gives 409 on a stale edit. A template is never "in use", so delete is always allowed and saved targets are never changed. No ERP question is left for this task.
- The add/edit dialog already existed as the shared Diet templates master (ADM-135) on the same `/diet-templates` page the Dietitian's menu opens. What this task added: closing with unsaved edits (Cancel, the close icon or Esc) now asks "Discard unsaved changes?" (opt-in for this master only), and Delete says "Targets already saved for patients will not change." Tests TC-DIE-027-06, 07, 09. The ADM-135 tests cover the fields, ranges, whole numbers, save body and conflict message.
- Not tested here (ERP side): the audit row under the dietitian's name, parallel creates (TC-DIE-027-09 API part), the Personal Trainer refusal (TC-DIE-027-10). Not checked in a browser or against the real ERP.

## Progress (2026-12-28)
- Checked the existing dialog against the card and added the missing tests (TC-DIE-027-01, 02, 03, 05, 08): Add shows the name and five values, all required, with no Delete (Edit shows Delete); the name is required and stops at 60 characters (the field's own limit, so a 61st character cannot be typed); the ends of every range are accepted and one step outside each is refused inline with nothing sent; macros that do not add up to the calories save without any warning; a double click on Save sends one request. The conflict message, discard confirmation, delete wording and the ERP's duplicate refusal were already tested (TC-ADM-135-05, TC-DIE-027-06, 07, 09).
- Deviations: the name field is labelled "Template name", the title is "Add diet template" / "Edit diet template" and the success toasts follow the shared master wording, not the DIET_TEMPLATE_* keys on the card; a case-insensitive duplicate is decided by the ERP, so the "A record with this name already exists." text shows whatever the ERP's field message says through the shared mapping, not a portal-side check.
- Not tested here (ERP or other pages): the audit row under the dietitian's name, the new template appearing in the Macro targets dropdown (same list, not separately checked), parallel creates, and the Personal trainer refusal (covered for every route by the route matrix tests). Checked with unit and component tests only; not checked in a browser or against the real ERP.

# ADM-125 — Document types master: list (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | Records masters and upload settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | CANCELLED |
| Blocked by | none (`portal.records_masters.document_types` documented) |
| Depends on | END-002, FND-006, FND-012, FND-013 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part A 6.1 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — List of document types (Masters, Clinic area) for holders of `masters.document_types` (Business Admin only per the ERP appendix; FRD 1.3 also lists the Super-admin only, so this matches). Columns: Document type, Category (Prescriptions, Reports), Who can upload (Patient and clinic, Clinic only), Visible to patient, Status (Active / Inactive), In use, Updated. The ERP returns all types, Prescriptions first then Reports, with `in_use`, `modified` and `updated`; no paging or search, so filter in the browser. There is no delete endpoint: deactivate instead (ERP wins; the framework's Delete is not offered). The sidebar in `src/nav/admin.ts` has no entry for it (Open question 12b: where does 'Masters > Clinic > Document types' live; proposed: a tab on an 'Masters - Clinic' page or an item shown only for `masters.document_types`).

**Scope** — In: list page, columns, in-browser search and sort, route gating by capability. Out: add/edit (ADM-126), upload settings (ADM-127).

**Acceptance criteria**
- AC-1 Given a holder of `masters.document_types`, When the page opens, Then the types are listed Prescriptions first then Reports, each with the six columns above and the 'In use' indication.
- AC-2 Given the search box, When the user types, Then rows filter in the browser by name (case-insensitive) and the footer shows 'N of M'.
- AC-3 Given a user without the capability (Clinic Admin), Then the item and route are not available and the server refuses the list with 403.
- AC-4 Given no types exist, Then 'No document types yet.' is shown.
- AC-5 Given the list cannot be loaded, Then 'Document types can't be loaded. Try again.' is shown with a retry.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_DOCTYPES_TITLE | Document types | Page title |
| ADMIN_DOCTYPES_NAME_COLUMN | Document type | Column |
| ADMIN_DOCTYPES_CATEGORY_COLUMN | Category | Column |
| ADMIN_DOCTYPES_WHO_COLUMN | Who can upload | Column |
| ADMIN_DOCTYPES_VISIBLE_COLUMN | Visible to patient | Column |
| ADMIN_DOCTYPES_STATUS_COLUMN | Status | Column |
| ADMIN_DOCTYPES_IN_USE_BADGE | In use | Badge |
| ADMIN_DOCTYPES_ACTIVE_BADGE | Active | Badge |
| ADMIN_DOCTYPES_INACTIVE_BADGE | Inactive | Badge |
| ADMIN_DOCTYPES_ADD_BUTTON | + Add Document Type | Button (ADM-126) |
| ADMIN_DOCTYPES_EMPTY | No document types yet. | Empty |
| ADMIN_DOCTYPES_LOAD_ERROR | Document types can't be loaded. Try again. | Error |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-125-01 | Component | P1 | Stub with 8 types | Open page | Order Prescriptions then Reports; columns present | AC-1 |
| TC-ADM-125-02 | Component | P1 | Stub | Type 'lab' | Filtered case-insensitively; footer N of M | AC-2 |
| TC-ADM-125-03 | Authz | P0 | Clinic Admin | Open route; call list | No item; 403 | AC-3 |
| TC-ADM-125-04 | Component | P2 | Empty stub | Open page | Empty message | AC-4 |
| TC-ADM-125-05 | API | P1 | Stub 500 | Open page; retry | Error then data | AC-5 |
| TC-ADM-125-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

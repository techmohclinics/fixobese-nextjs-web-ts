# ADM-076 — Packages list in Masters

| Field | Value |
| ----- | ----- |
| Epic | S5 Packages and visits left |
| Portal | Admin / Support |
| Type | Feature |
| Priority | P2 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP B15 to B18 (packages) not built; no package endpoints in the 74 documented endpoints |
| Depends on | FND-006, ADM-050 |
| FRD reference | FRD_Fixobese_Admin_Appointment_Booking_docx.txt 9, 9.1 |

**ERP guide v2 (2026-12-15)** — `portal.packages.packages` (list, inactive too) and `portal.packages.set_package_active` exist (capability `package.edit`). Assigning a package to a patient is still not built (B16).

**Description** — Masters > Clinic > Packages. Admin / Support (their clinics) and the Super-admin (all clinics) build packages by mixing services. A package lists the visits included and how long it lasts; there is no price and no payment. The list shows name, clinics, duration in months, services with sessions and free trials, status Active / Inactive; '+ New package' or a row opens the builder (ADM-077). Capability `package.edit` (Business Admin, Clinic Admin). The endocrinologist cannot create or edit packages (only assigns one: END-012). Whether the Masters entry sits in the Admin sidebar group 'Clinic' is not in the Figma: Open question 35.

Open question 36: package endpoints (list, save, deactivate) and error codes are not in the ERP guide; ERP tasks B15-B18 to confirm shape (including whether a package in use can be deleted or only made Inactive; the project decision is archive/deactivate, OD-3).

**Scope** — In: List, filters (status, clinic), empty/error, row opens builder, scope by clinic. Out: Builder form (ADM-077).

**Acceptance criteria**
- AC-1 Given the list opens, Then each package shows name, clinics, 'N months', services with sessions and free trials, and status.
- AC-2 Given a Clinic Admin, Then only packages available in their clinics are listed; the Super-admin sees all.
- AC-3 Given the status filter, Then Active, Inactive or All packages are shown.
- AC-4 Given '+ New package' or a row is chosen, Then the builder opens (ADM-077).
- AC-5 Given no packages, Then 'No packages yet' is shown with the '+ New package' button.
- AC-6 Given a user without `package.edit`, Then the page is hidden/forbidden and the server refuses writes.
- AC-7 Given the ERP fails, Then the shared error state with 'Try again' is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability and clinic scope; out-of-scope answers like not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_PACKAGES_TITLE | Packages | Page title |
| ADMIN_PACKAGES_NEW_BUTTON | + New package | Header button |
| ADMIN_PACKAGES_COLUMN_NAME | Package | Column |
| ADMIN_PACKAGES_COLUMN_CLINICS | Clinics | Column |
| ADMIN_PACKAGES_COLUMN_DURATION | Duration | Column |
| ADMIN_PACKAGES_COLUMN_SERVICES | Services | Column |
| ADMIN_PACKAGES_COLUMN_STATUS | Status | Column |
| ADMIN_PACKAGES_DURATION_VALUE | {months} months | Cell |
| ADMIN_PACKAGES_STATUS_ACTIVE | Active | Chip |
| ADMIN_PACKAGES_STATUS_INACTIVE | Inactive | Chip |
| ADMIN_PACKAGES_SERVICE_ITEM | {service} · {sessions} sessions · {trials} free trial | Cell |
| ADMIN_PACKAGES_EMPTY | No packages yet | Empty state |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-076-01 | E2E | P1 | 3 packages | Open | Rows with all fields | AC-1 |
| TC-ADM-076-02 | Authz | P0 | Clinic Admin of clinic A | Open | Only A packages | AC-2 |
| TC-ADM-076-03 | Component | P2 | Mixed statuses | Filter Inactive | Only inactive | AC-3 |
| TC-ADM-076-04 | E2E | P1 | Row | Click / New | Builder opens | AC-4 |
| TC-ADM-076-05 | Component | P1 | None | Open | Empty text + button | AC-5 |
| TC-ADM-076-06 | Authz | P0 | Endocrinologist | Open URL; replay save | Forbidden; 403 | AC-6 |
| TC-ADM-076-07 | Component | P1 | ERP 500 | Open | Error state | AC-7 |
| TC-ADM-076-LBL | Component | P1 | Task finished | Check every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | all label keys |

**Progress notes (2026-12-16)** — Packages list under Clinic in the Admin menu (capability `package.edit`, route `/packages`), built on the shared master page: name, clinics (the user's own, plus '+N other clinics'), 'N months', services with sessions and free trials, status, last updated; sort, search and the shared empty and error states ('No packages yet' with + New package; Try again). A row or + New package opens the builder. The list is the ERP's (scope by clinic, inactive ones too); a Business Admin sees every clinic. Packages are never deleted, so the master page got a `canDelete` switch (default on) and the dialog has no Delete here. Not checked in a browser.

# ADM-106 — Medicine slots master: list (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | Prescription masters and medication settings |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P1 |
| Initial status | READY FOR REVIEW |
| Blocked by | ERP: no Medicine slots endpoint in the 74 documented endpoints (capability `masters.medicine_slots` exists; no ERP task id yet) |
| Depends on | ADM-105, END-002, END-005, SHR-009 |
| FRD reference | FRD_Fixobese_Admin_Medicines_Dose_Titration_docx.txt 1.3, 5.3 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Read-only list of Medicine slots with the columns Slot, From, To, Meal and Order (defaults Morning 05:00 - 11:59, Afternoon, Evening, Night). Slots group the schedule on the patient's Medicines screen and the Next dose card and apply to all clinics. FRD 1.3 shows Admin / Support with 'View' on Medicine slots; the ERP appendix gives `masters.medicine_slots` to the Business Admin only. The capability wins: the tab and endpoint are for holders of `masters.medicine_slots`; Clinic Admin sees slot names only indirectly (slot preview in END-005). Open question 5: should Clinic Admin get read access to the slots (capability change) as the FRD says? The UI is built against a typed adapter and a stub until the ERP provides list and save endpoints.

**Scope** — In: list with the five columns, order by Order, loading/empty/error, capability gating, adapter stub. Out: edit dialog and validation (ADM-107, ADM-108).

**Acceptance criteria**
- AC-1 Given the Medicine slots tab, When it loads, Then rows are shown ordered by 'Order' with columns Slot, From, To, Meal, Order (From/To in HH:MM).
- AC-2 Given the default data, Then the four default slots are shown: Morning 05:00 - 11:59, and the Afternoon, Evening and Night windows as configured (values come from the server, not from code).
- AC-3 Given a user without `masters.medicine_slots`, Then the tab is not shown and the server refuses the list with 403.
- AC-4 Given the list cannot be loaded, Then 'Medicine slots can't be loaded. Try again.' is shown and dependent previews (END-005, SHR-009) show their unavailable states; nothing is replaced by hard-coded defaults.
- AC-5 Given no slots exist, Then 'No medicine slots yet.' is shown.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_SLOTS_TITLE | Medicine slots | Tab heading |
| ADMIN_SLOTS_SUBTITLE | Groups the medicines schedule in the app. Applies to all clinics. | Subtitle (proposed) |
| ADMIN_SLOTS_SLOT_COLUMN | Slot | Column |
| ADMIN_SLOTS_FROM_COLUMN | From | Column |
| ADMIN_SLOTS_TO_COLUMN | To | Column |
| ADMIN_SLOTS_MEAL_COLUMN | Meal | Column |
| ADMIN_SLOTS_ORDER_COLUMN | Order | Column |
| ADMIN_SLOTS_LOAD_ERROR | Medicine slots can't be loaded. Try again. | Error |
| ADMIN_SLOTS_EMPTY | No medicine slots yet. | Empty state (proposed) |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-106-01 | Component | P1 | Stub returns 4 slots unordered | Open tab | Sorted by Order; five columns | AC-1, AC-2 |
| TC-ADM-106-02 | Authz | P0 | User without masters.medicine_slots | Open tab; call list | No tab; 403 | AC-3 |
| TC-ADM-106-03 | Component | P1 | Stub fails | Open tab | Error message; previews unavailable; no defaults | AC-4 |
| TC-ADM-106-04 | Component | P2 | Stub empty | Open tab | Empty message | AC-5 |
| TC-ADM-106-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

**Progress notes (2026-12-16)** — Reopened. ERP guide v3 adds `portal.medicine_slots.slots` (read only) with capability `medicine_slots.view` for Business Admin, Clinic Admin and Endocrinologist, so Clinic Admin can read the slots after all (open question 5). Built as a read-only page, Medicine slots (/medicine-slots), in the Clinic group; slots are edited in the ERP, there is no write.

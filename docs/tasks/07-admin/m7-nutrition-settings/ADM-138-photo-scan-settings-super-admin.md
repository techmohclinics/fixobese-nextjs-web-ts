# ADM-138 — Photo scan settings (Super-admin)

| Field | Value |
| ----- | ----- |
| Epic | Nutrition settings (meal slots and photo scan) |
| Portal | Admin / Support (and Super-admin by capability) |
| Type | Feature |
| Priority | P2 |
| Initial status | CANCELLED |
| Blocked by | ERP C12 (nutrition settings; capability `settings.nutrition`; no endpoint documented; exact task id to confirm) |
| Depends on | ADM-137, FND-013, FND-015, FND-017 |
| FRD reference | FRD_Fixobese_Admin_Records_Food_docx.txt Part B 13.4, 9.5, 15 |

**Cancelled (2026-12-15)** — The Super-admin (Business Admin) works in the ERP's own portal, not in this one, so this Super-admin-only screen is not built here. The ERP keeps enforcing its own rules. Reopen only if the decision changes.

**Description** — Settings card for holders of `settings.nutrition`: Scan a photo (On / Off; when off the app shows only Search food and Saved meals), Low match threshold (items below this confidence get the 'Low match · check' tag; default 70 %) and Keep meal photos (whether the photo is stored with the log so staff can see it). Changes are audited (FRD 15). Open question 27: the valid range of the threshold is not given (proposed whole number 1 to 100); what happens to photos already stored when 'Keep meal photos' is switched off (deleted or just hidden)? The Food log tab (ADM-129) honours the setting by not drawing photo thumbnails.

**Scope** — In: view, edit, validation, save, audit expectation. Out: AI recognition and the app behaviour.

**Acceptance criteria**
- AC-1 Given a holder of `settings.nutrition`, When the card opens, Then it shows 'Scan a photo' on/off, 'Low match threshold' (default 70) with '%' and 'Keep meal photos' with their saved values.
- AC-2 Given a threshold of 0, 101, 70.5 or empty, When Save is pressed, Then 'Enter a whole number from 1 to 100.' is shown and nothing is sent (range per Open question 27); 1, 70 and 100 are accepted.
- AC-3 Given 'Scan a photo' is switched off, Then the threshold control stays visible but is marked as not in use ('Photo scan is off.').
- AC-4 Given valid values, When Save is pressed, Then the button is disabled while pending and 'Photo scan settings saved.' is shown only after the server confirms.
- AC-5 Given 'Keep meal photos' is switched from on to off, Then a confirmation 'Meal photos already stored will no longer be shown to staff.' (wording pending Open question 27) is shown before saving.
- AC-6 Given the server rejects the save (409 or other), Then the form keeps the values, a mapped message is shown and no success is displayed.
- AC-7 Given a user without `settings.nutrition`, Then the card is not shown and the server refuses read and write with 403.
- AC-8 Given a saved change, Then the audit log records user, role, record and timestamp.

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization (server-side capability + scope; out-of-scope = same answer as not found)  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | --- | --- |
| ADMIN_PHOTOSCAN_TITLE | Photo scan settings | Card title |
| ADMIN_PHOTOSCAN_ENABLED_LABEL | Scan a photo | Toggle |
| ADMIN_PHOTOSCAN_ENABLED_HELPER | When off, the app shows only Search food and Saved meals. | Helper |
| ADMIN_PHOTOSCAN_THRESHOLD_LABEL | Low match threshold | Number |
| ADMIN_PHOTOSCAN_THRESHOLD_HELPER | Items below this confidence get the 'Low match · check' tag. | Helper |
| ADMIN_PHOTOSCAN_KEEP_LABEL | Keep meal photos | Toggle |
| ADMIN_PHOTOSCAN_KEEP_HELPER | Store the photo with the log so staff can see it. | Helper |
| ADMIN_PHOTOSCAN_THRESHOLD_ERROR | Enter a whole number from 1 to 100. | Inline (proposed range) |
| ADMIN_PHOTOSCAN_OFF_NOTE | Photo scan is off. | Note |
| ADMIN_PHOTOSCAN_KEEP_CONFIRM | Meal photos already stored will no longer be shown to staff. | Confirmation (proposed) |
| ADMIN_PHOTOSCAN_SAVE_BUTTON | Save settings | Button |
| ADMIN_PHOTOSCAN_SAVED_TOAST | Photo scan settings saved. | Toast |
| ADMIN_PHOTOSCAN_SAVE_ERROR | Settings couldn't be saved. Try again. | Inline |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-138-01 | Component | P1 | Stub defaults | Open card | On, 70, per saved values | AC-1 |
| TC-ADM-138-02 | Unit | P0 | Threshold | 0, 101, 70.5, '', 1, 70, 100 | Four errors; three accepted | AC-2 |
| TC-ADM-138-03 | Component | P2 | Scan off | Open card | Note shown; threshold marked unused | AC-3 |
| TC-ADM-138-04 | API | P0 | Slow stub | Save twice | One request; toast after confirm | AC-4 |
| TC-ADM-138-05 | Component | P1 | Keep on -> off | Press Save | Confirmation before request | AC-5 |
| TC-ADM-138-06 | API | P1 | Stub 409/500 | Save | Values kept; message | AC-6 |
| TC-ADM-138-07 | Authz | P0 | Clinic Admin | Open card; call save | No card; 403 | AC-7 |
| TC-ADM-138-08 | API | P1 | Staging when available | Save; read audit | Audit entry | AC-8 |
| TC-ADM-138-LBL | Component | P2 | Label catalogue | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; render the screen with each label replaced by its key | No hard-coded English text is shown; a missing key fails the label check | none (labels) |

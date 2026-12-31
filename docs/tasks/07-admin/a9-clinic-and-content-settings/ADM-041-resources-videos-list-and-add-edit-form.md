# ADM-041 — Resources & videos: list and add/edit form

| Field | Value |
| ----- | ----- |
| Epic | A9 Clinic details, reminders and patient content |
| Portal | Admin / Support (Admin, Super-admin, Counsellor) |
| Type | Feature |
| Priority | P2 |
| Initial status | WAITING EXTERNAL |
| Blocked by | ERP: no endpoint documented for this screen and no ERP task id stated in the guide (ask the ERP team); thumbnail upload needs a file category the ERP does not offer (`files.init_upload` accepts only Prescriptions/Reports) |
| Depends on | FND-013, FND-016, FND-017, ADM-005 |
| FRD reference | FRD_Fixobese_Admin_Home_Profile_Settings 5.4 Resources & Videos |

**Description** — The existing Content library under Reminders & content is renamed 'Resources & videos' and gets the fields the app's video cards need. List shows thumbnail, category, title, type, length, visibility and a 'Home' tag for items shown on Home. '+ Add / Edit' opens the form: Title (mandatory, max 80), Category (Nutrition, Activity, Psychology, Plastic surgery, Medicines; mandatory), Type (Video, Video · deep link, Procedure page, Post; mandatory), Duration in minutes (mandatory for videos, 1 to 120, shown as 'N min'), Video Link (mandatory for videos; the address the video plays from), Thumbnail (JPG or PNG, 16:9, up to 2 MB; when missing the app shows a dark placeholder with a play button), Visible in the App (off hides it), Show on Home (Home shows the first two visible videos marked Show on Home, in list order). The app's Resources & videos page lists all visible videos in a two-column grid under 'All videos'; Procedure pages and posts are not shown in the app (FRD section 9, which is not in the text we received: Open question 1, confirm). Video links must be validated as http(s) URLs and opened only through the safe opener (FND-016). Open question 2: which host(s) may videos come from, and is 'Video · deep link' an app route or an external URL. Open question 3: ordering control (drag, up/down) for 'list order'.

**Scope** — In: list, form, validation, thumbnail check, visibility and Home flags, reorder, delete/archive decision. Out: App rendering.

**Acceptance criteria**
- AC-1 Given resources exist, When the list renders, Then each row shows thumbnail, category, title, type, length ('N min'), visibility and a 'Home' tag where Show on Home is on.
- AC-2 Given the form, When Title is empty or over 80 characters, or Category or Type is missing, Then field errors show and Save is disabled.
- AC-3 Given Type is Video, When Duration is missing or outside 1-120, or Video Link is missing or not an http(s) URL, Then errors show; for other types these fields are optional.
- AC-4 Given a thumbnail, When it is not JPG/PNG, over 2 MB, or not 16:9, Then it is rejected with a clear error before upload (existing: COMMON_UPLOAD_TYPE_ERROR / COMMON_UPLOAD_SIZE_ERROR for type and size).
- AC-5 Given Visible in the App is off, When saved, Then the item is hidden from the app and Show on Home has no effect (shown disabled).
- AC-6 Given more than two visible videos have Show on Home, When the list renders, Then only the first two in list order show the 'Home' tag as active (the others show it greyed with a hint).
- AC-7 Given the user lacks the capability, When the screen is requested, Then it is read-only or forbidden and the server refuses writes with 403.
- AC-8 Given the audit rule, When a resource is added or changed, Then a server-side audit entry exists ('Changes to ... resources').

**Checklist** — [ ] Dev  [ ] Labels  [ ] Authorization  [ ] Audit  [ ] Notifications  [ ] API adapter  [ ] Accessibility  [ ] Responsive  [ ] Tests written  [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| ADMIN_RESOURCES_TITLE | Resources & videos | Page title (renamed from Content library) |
| ADMIN_RESOURCES_ADD_BUTTON | + Add | Button |
| ADMIN_RESOURCES_COLUMN_THUMBNAIL | Thumbnail | Column |
| ADMIN_RESOURCES_COLUMN_CATEGORY | Category | Column |
| ADMIN_RESOURCES_COLUMN_TITLE | Title | Column |
| ADMIN_RESOURCES_COLUMN_TYPE | Type | Column |
| ADMIN_RESOURCES_COLUMN_LENGTH | Length | Column |
| ADMIN_RESOURCES_COLUMN_VISIBILITY | Visibility | Column |
| ADMIN_RESOURCES_HOME_BADGE | Home | Tag |
| ADMIN_RESOURCES_LENGTH_LABEL | {n} min | Length text |
| ADMIN_RESOURCES_FORM_ADD_TITLE | Add resource | Dialog title |
| ADMIN_RESOURCES_FORM_EDIT_TITLE | Edit resource | Dialog title |
| ADMIN_RESOURCES_TITLE_LABEL | Title | Field |
| ADMIN_RESOURCES_CATEGORY_LABEL | Category | Field |
| ADMIN_RESOURCES_CATEGORY_NUTRITION | Nutrition | Option |
| ADMIN_RESOURCES_CATEGORY_ACTIVITY | Activity | Option |
| ADMIN_RESOURCES_CATEGORY_PSYCHOLOGY | Psychology | Option |
| ADMIN_RESOURCES_CATEGORY_PLASTIC_SURGERY | Plastic surgery | Option |
| ADMIN_RESOURCES_CATEGORY_MEDICINES | Medicines | Option |
| ADMIN_RESOURCES_TYPE_LABEL | Type | Field |
| ADMIN_RESOURCES_TYPE_VIDEO | Video | Option |
| ADMIN_RESOURCES_TYPE_VIDEO_DEEP_LINK | Video · deep link | Option |
| ADMIN_RESOURCES_TYPE_PROCEDURE | Procedure page | Option |
| ADMIN_RESOURCES_TYPE_POST | Post | Option |
| ADMIN_RESOURCES_DURATION_LABEL | Duration (minutes) | Field |
| ADMIN_RESOURCES_VIDEO_LINK_LABEL | Video Link | Field |
| ADMIN_RESOURCES_THUMBNAIL_LABEL | Thumbnail | Field |
| ADMIN_RESOURCES_THUMBNAIL_HELPER | JPG or PNG, 16:9, up to 2 MB. When missing, a dark placeholder with a play button is shown. | Helper |
| ADMIN_RESOURCES_THUMBNAIL_RATIO_ERROR | Use a 16:9 image. | Error |
| ADMIN_RESOURCES_VISIBLE_LABEL | Visible in the App | Switch |
| ADMIN_RESOURCES_SHOW_ON_HOME_LABEL | Show on Home | Switch |
| ADMIN_RESOURCES_TITLE_ERROR | Enter a title of up to 80 characters. | Error |
| ADMIN_RESOURCES_DURATION_ERROR | Enter a duration from 1 to 120 minutes. | Error |
| ADMIN_RESOURCES_LINK_ERROR | Enter a valid video link. | Error |
| ADMIN_RESOURCES_EMPTY | No resources yet. | Empty state |
| ADMIN_RESOURCES_SAVED_TOAST | Resource saved. | Toast |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-ADM-041-01 | API | P1 | 3 resources | Render list | Columns, 'N min', Home tag | AC-1 |
| TC-ADM-041-02 | Unit | P1 | 81-char title; no category | Save | Errors | AC-2 |
| TC-ADM-041-03 | Unit | P1 | Video: duration 0/121; link 'abc' | Save | Errors; non-video optional | AC-3 |
| TC-ADM-041-04 | Component | P1 | PNG 3 MB; GIF; 4:3 JPG | Choose | Size, type and ratio errors | AC-4 |
| TC-ADM-041-05 | Component | P2 | Visible off | Save | Hidden; Show on Home disabled | AC-5 |
| TC-ADM-041-06 | Component | P2 | 3 Home videos | Render | First two active | AC-6 |
| TC-ADM-041-07 | Authz | P0 | No capability | Open; POST | Read-only/forbidden; 403 | AC-7 |
| TC-ADM-041-08 | API | P1 | ERP contract test | Save | Audit entry | AC-8 |
| TC-ADM-041-LBL | Unit | P2 | none | Label check | Every key in the UI labels table exists in uiLabels.ts and ui-labels-en.json; rendering the screen with each label replaced by its key shows no hard-coded English text; a missing key fails the label check | all |

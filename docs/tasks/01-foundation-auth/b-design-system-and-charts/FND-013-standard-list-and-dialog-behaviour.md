# FND-013 — Standard list and dialog behaviour

| Field | Value |
| ----- | ----- |
| Epic | B — Design system and charts |
| Portal | All three |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none (server-side filter/sort params depend on OD-1; build with client contract and fixtures) |
| Depends on | FND-004 |
| FRD reference | Dietitian 2.4; Endocrinologist 2.4; DEVELOPMENT_PLAN.md section 3.4 |

**Description** — The common pattern every list screen reuses: ID/name filter above the list, default sort "Last updated on" descending, page-size buttons 20/100/500/2500 (default 20), footer "N of M", row click opens the dialog (masters) or detail page (patients), and the centred add/edit dialog: title, close "✕", footer with Delete (left, edit mode only), Cancel and Save (right), mandatory fields marked with a red asterisk, inline validation with the dialog staying open. Provide as composable `ListScreen` + `useListState` + `FormDialog` that portal tasks configure with columns and adapters.

**Scope**
- In: list state in URL query (`q`, `sort`, `dir`, `size`, `page`); debounced (250 ms) case-insensitive matching on ID and name (server-backed when the adapter supports it, client-side fallback); sort indicators; page sizes 20, 100, 500, 2500 and prev/next; footer "N of M" (N = rows shown, M = total matching) with optional suffix slot (for example "· clinic"); empty state (default "No records match." and per-screen override); loading skeleton; error state with retry; row click and keyboard activation; `FormDialog` with Delete/Cancel/Save, confirm-before-delete via FND-004 confirmation, Save busy state (double-submit guard from FND-017), inline field errors from server `fieldErrors`, mandatory asterisk, focus first invalid field.
- Out: per-screen columns, chips and filters (portal tasks); virtualization decisions (HRD-004 may require); delete policy (OD-3: archive instead of delete for in-use masters).

**Acceptance criteria**
- AC-1 Given a list, when the user types "priya" or "PRIYA" or "fxo-00", then rows whose ID or name contains the text (case-insensitive) are shown, the footer updates, and the match is trimmed of surrounding spaces.
- AC-2 Given no sort chosen, then the list sorts by "Last updated on" descending; clicking a sortable header toggles ascending/descending and updates `aria-sort`; sort and filter persist in the URL and survive reload and Back.
- AC-3 Given the pager, then buttons 20, 100, 500, 2500 are shown, default 20 is active, choosing one resets to page 1, the choice is kept per list in the URL; sizes outside the set in the URL fall back to 20.
- AC-4 Given 137 matching records and page size 20 on page 1, then the footer shows "20 of 137"; on the last page it shows "17 of 137"; with 0 results "0 of 0" plus the empty state.
- AC-5 Given a row is clicked (or focused and Enter/Space pressed), then the record's dialog (masters) or detail page (patients) opens; clicks on inner controls (checkbox, link, button) do not trigger row navigation.
- AC-6 Given Add or row click on a master, then a centred dialog opens with title, "✕" close, and footer: Delete (left, only in edit mode), Cancel and Save (right); Escape and "✕" close; unsaved changes prompt via FND-017.
- AC-7 Given mandatory fields, then each shows a red "*"; on Save with an empty mandatory field the dialog stays open, inline messages show under the fields, focus moves to the first invalid field, no request is sent.
- AC-8 Given the server returns `fieldErrors` (for example unique name "A record with this name already exists."), then they render inline on the matching field and the dialog stays open.
- AC-9 Given Delete, then a confirmation dialog appears; on confirm the delete request is sent; on success the dialog closes and the list refreshes; on a server `conflict` (record in use) the dialog stays open with the mapped message (archive path per OD-3).
- AC-10 Given the search yields no rows, then the empty state shows the screen-specific message (for example "No patients match these filters."); given loading, a skeleton; given an error, a retry panel using `ERR_*`.
- AC-11 Given 2500 rows per page, then the list stays interactive (budget in HRD-004).

**Checklist**
- [x] Dev · [x] Labels · [ ] Authorization (list data scoped server-side per FND-012; nothing to verify until FND-012 exists) · [x] Audit: n/a (calls by consumers) · [x] Notifications: n/a · [x] API adapter (server mode takes the `total` from the paginated envelope of FND-001; client fallback built) · [x] Accessibility · [ ] Responsive (table scrolls inside its card via `Table`; needs a browser pass at 360/768/1280) · [x] Tests written · [x] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| COMMON_SEARCH_PLACEHOLDER | Search by ID or name | Filter input |
| COMMON_SEARCH_ARIA | Filter list by ID or name | Filter input |
| COMMON_SORT_LAST_UPDATED | Last updated on | Default sort column/label |
| COMMON_PAGER_SIZE_LABEL | Rows per page | Pager group |
| COMMON_PAGER_SIZE_OPTION_ARIA | Show {count} records per page | Each size button |
| COMMON_PAGER_FOOTER | {count} of {total} | Footer ("N of M") |
| COMMON_PAGER_FOOTER_WITH_CONTEXT | {count} of {total} · {context} | Footer with clinic/records suffix |
| COMMON_PAGER_PREVIOUS | Previous | Pager |
| COMMON_PAGER_NEXT | Next | Pager |
| COMMON_PAGER_PAGE_ARIA | Page {page} of {pages} | Pager |
| COMMON_EMPTY_NO_RESULTS | No records match. (proposed default) | Empty state |
| COMMON_DIALOG_REQUIRED_NOTE | * Required (proposed) | Dialog footer note |
| COMMON_DELETE_CONFIRM_TITLE | Delete this record? (proposed) | Confirmation |
| COMMON_DELETE_CONFIRM_BODY | This cannot be undone. (proposed) | Confirmation |
| existing: COMMON_BUTTON_SAVE, COMMON_BUTTON_CANCEL, COMMON_BUTTON_DELETE, COMMON_DIALOG_CLOSE_ARIA, COMMON_SORT_*_ARIA, ERR_* | | |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-013-01 | Component | P0 | Rows "Priya Shah/FXO-0012", "Ravi Patel/FXO-0013" | Type "PRIYA"; clear; type " fxo-0013 " | One row, then both, then Ravi only; footer "1 of 2" | AC-1 |
| TC-FND-013-02 | Component | P0 | Rows with updatedAt differing | Render with no sort | Newest first; "Last updated on" descending | AC-2 |
| TC-FND-013-03 | Component | P1 | URL `?sort=name&dir=asc&size=100` | Load, reload, Back | State preserved; `aria-sort` ascending on Name | AC-2 |
| TC-FND-013-04 | Unit | P0 | URL `size=50` and `size=2500` | Parse | 50 -> 20; 2500 accepted | AC-3 |
| TC-FND-013-05 | Component | P0 | 137 rows | Page 1 then last page at size 20 | "20 of 137" then "17 of 137" | AC-4 |
| TC-FND-013-06 | Component | P1 | Empty result | Type "zzz" | "0 of 0" + empty state | AC-4, AC-10 |
| TC-FND-013-07 | Component | P1 | Row with a checkbox and link | Click row, click checkbox, press Enter on row | Row opens twice (click, Enter); checkbox does not navigate | AC-5 |
| TC-FND-013-08 | Component | P0 | FormDialog edit mode vs add mode | Open each | Edit: Delete left, Cancel+Save right; Add: no Delete; "✕" and Escape close | AC-6 |
| TC-FND-013-09 | Component | P0 | Mandatory Name empty | Press Save | Asterisk visible; inline error; dialog open; focus on Name; zero requests | AC-7 |
| TC-FND-013-10 | API | P0 | Mock server fieldErrors `name: "A record with this name already exists."` | Save duplicate name | Message under Name; dialog open | AC-8 |
| TC-FND-013-11 | Component | P1 | Delete flow | Click Delete, Cancel, Delete, Confirm; then mock 409 | Cancel keeps dialog; confirm sends request; 409 shows mapped message and dialog stays | AC-9 |
| TC-FND-013-12 | Component | P1 | Loading/error | Render states | Skeleton; error panel with Try again | AC-10 |
| TC-FND-013-13 | Authz | P0 | Dietitian scope | Search for out-of-scope ID | No rows; total not leaked | AC-1, FND-012 |
| TC-FND-013-14 | A11y | P1 | List + dialog | Keyboard-only run | Reachable pager, sort, rows; dialog trap/restore | AC-5, AC-6 |
| TC-FND-013-15 | Component | P2 | 2500 rows fixture | Render and type in search | Input latency under 200 ms in test | AC-11 |
| TC-FND-013-LBL | Unit | P1 | Catalogue | All keys exist; list/dialog with keys shows no English | Pass | All |

## Implementation notes

Status: READY FOR REVIEW (branch `feature/platform-foundation`).

- `src/lib/list-state.ts`: URL param parse/serialise (`q`, `sort`, `dir`, `size`, `page`; defaults omitted; sizes outside 20/100/500/2500 fall back to 20; bad `dir`/`page` fall back), case-insensitive trimmed ID/name match, stable sort (empty values last), pagination.
- `src/hooks/use-list-state.ts` (`useListState`): state in the URL via `next/navigation`; search is local and debounced 250 ms into `q` (replace, resets to page 1); sort, size and page use push so Back works; an external URL change (Back) updates the search box.
- `src/components/ui/list-screen.tsx` (`ListScreen`): search box, sortable headers (default sort is column id `updated` descending, i.e. "Last updated on"), `Pager` footer ("N of M", optional context suffix), skeleton, retry panel with `ERR_*`, empty state with a per-screen `emptyKey`, keyboard/click rows that ignore inner controls. Client mode filters/sorts/pages locally; passing `total` switches to server mode (rows are the current page, `onParamsChange` reports the URL state to fetch with). It wraps itself in `Suspense` because `useSearchParams` needs it for static pages.
- `src/components/ui/form-dialog.tsx` (`FormDialog`): Delete left (edit mode only), Cancel and Save right, `required` fields show the asterisk, client `validate()` keeps the dialog open and sends nothing, server `AppError.fieldErrors` render under the matching field, other errors show the mapped `ERR_*` in the dialog (a `conflict` on delete keeps it open), delete asks via the FND-004 confirmation, in-flight guard against double submit, focus moves to the first invalid field. `PAGE_SIZES` is now defined once in `lib/api/pagination.ts` and re-exported by `Pager`.
- Test helper `src/test/mock-navigation.ts` gives an in-memory `next/navigation` for component tests.
- Not done / for later: (1) the unsaved-changes prompt on close belongs to FND-017 and is not wired; Save uses a local ref guard until FND-017's submit guard exists. (2) Per-screen filter chips/columns and the OD-3 archive-instead-of-delete policy are left to portal tasks. (3) No virtualization; 2500 rows filter in test well under 200 ms but the real budget is HRD-004. (4) The authorisation row stays open: scoping is a server concern (FND-012). (5) `COMMON_EMPTY_NO_RESULTS`, `COMMON_DIALOG_REQUIRED_NOTE`, `COMMON_DELETE_CONFIRM_*` are marked "(proposed)" in the table and need BA/UX sign-off.
- Tests: `src/components/ui/__tests__/list-and-dialog.test.tsx` (TC-FND-013-01..15, LBL). Verified: typecheck, lint (0 errors), labels:check, build, 129 tests pass.

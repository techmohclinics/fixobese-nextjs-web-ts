# FND-004 — Design-system component library

| Field | Value |
| ----- | ----- |
| Epic | B — Design system and charts |
| Portal | All |
| Type | Feature |
| Priority | P0 |
| Initial status | READY FOR REVIEW |
| Blocked by | none |
| Depends on | FND-003 |
| FRD reference | DEVELOPMENT_PLAN.md section 3.2 and 3.8; Dietitian/Endocrinologist FRD 2 ("light mode only; no theme toggle", shared list/dialog/detail/child-table/Comments-Activity components) |

**Rule: every input has a placeholder (2026-12-15).** `TextField`, `PasswordField` and `TextareaField` require `placeholderKey` (a label key), so a field without one does not compile. Raw `<Input>`, `<Textarea>` and `<input>` elements must pass `placeholder={getUiLabel(...)}`; the guard test `TC-FND-004-90` (`src/components/ui/__tests__/placeholders.test.ts`) fails the build otherwise. Native date, file, checkbox, radio and time inputs are exempt (the browser shows its own format). Dropdowns already carry a "Select" first option. Write a placeholder as an example ("e.g. HbA1c") or an instruction ("Enter your password"), never as a replacement for the label.

**Description** — Complete and harden the shared component set in `src/components/ui/` so portal tasks only compose, never re-implement. Light mode only: no dark-mode classes, no theme toggle. Everything accessible (keyboard, visible focus, label/error association, contrast, reduced motion) and label-driven.

Already present: alert, avatar, badge, breadcrumb, button, card, checkbox, chip, date-picker, date-range-picker, dialog, empty-state, field, input, label-button, label-text, loader, progress, range-picker, select, separator, skeleton, switch, table, tabs, tag, text-field, textarea, timeline (showcase at `/components`).
To build or extend: password input with toggle (extract from `sign-in-form.tsx`, which currently renders its own absolutely-positioned button), segmented control, pager (page-size buttons), sortable table headers, drawer (side panel for notifications), confirmation dialog, file upload, toast + inline feedback region, required-field asterisk, empty-state variants, skeleton variants (table/card/chart), tabs with keyboard roving, date picker constraints (min/max/disabled dates, keyboard grid), timeline extension for Activity.


**Role themes (design update, Figma "Dashboard UI Samples", file `ahzYAFdjjpvjL3pmbZl5lN`, nodes 1795:3053 / 3346 / 3907)** — the design team supplied one dashboard layout per role, so colour is no longer a single green palette. The shell sets `data-portal-theme="<role>"` (also on `<html>` so drawers and dialogs inherit it) and `globals.css` overrides the tokens per role:
| Role | Frame | Primary / hover | Sidebar | Top bar |
| ---- | ----- | --------------- | ------- | ------- |
| Endocrinologist (including endocrinologists who also hold the admin role; same portal, no separate admin portal) | Dark navy `#02213a`, white content panel | `#055391` / `#044274` | transparent on navy, white text, active item = white pill with navy text, group headings `#6295bd` | navy, white text, role chip `#033257` |
| Dietitian | Light green gradient `#f4fcec` to white | `#325d0e` / `#163100` | white card, border `#e5f9d5`, active item solid `#507b2c`, red Log out | light, mark `#507b2c`, role chip with green dot |
| Personal trainer (gym coach) | Light blue gradient `#edf7fe` to white | `#055391` / `#044274` | white card, border `#bfd6e8`, active item solid `#055391`, red Log out | light, mark `#055391`, role chip with blue dot |
Screens without a signed-in role (sign-in, verify, forgot/reset, activate) use the navy/admin palette (primary `#055391`) as the default tokens; the Dietitian theme overrides them with green. Sidebar rules follow Figma: no outline on the navy sidebar, one rule above Log out only, no curved lines.
Shell tokens added: `--shell-bg`, `--topbar-*`, `--chip-*`, `--avatar-*`, `--sidebar-border/-heading/-item/-hover`, `--profile-*`, `--logout-fg`. Components keep using `primary`, `accent`, `ring` etc., so every shared component follows the role automatically. Figma also uses Geist for headings (H1 28/34, H2 24/30, H3 20/26, H6 14/18); the code still uses Figtree for headings. Decision (design team, confirmed): headings must match Figma, so Geist is used for headings (`--font-geist`, `--font-family-heading`), Figtree for body text.

**Scope**
- In: components listed, props typed (label keys not strings), Storybook-less showcase page sections at `/components` for every component and state (default, hover, focus, disabled, error, loading, empty); light-mode token audit; `prefers-reduced-motion` handling; `forwardRef` and `aria-*` pass-through; focus trap and restore in dialog/drawer; `Escape` closes; scroll lock; inline validation association via `aria-describedby`/`aria-invalid`; mandatory asterisk (red `*`, `aria-hidden` with `required` attribute announced); toast region `aria-live="polite"`, errors `role="alert"`.
- Out: chart wrappers (FND-005); list/dialog behaviour contracts (FND-013); upload primitive logic (FND-016); shell (FND-006).

**Acceptance criteria**
- AC-1 Given any text input/select/date/checkbox/textarea with an error, when rendered, then the error is inline under the field, linked by `aria-describedby`, the control has `aria-invalid="true"`, and screen readers announce it on submit (focus moves to first invalid field).
- AC-2 Given a mandatory field, when rendered, then a red asterisk `*` follows the label (hidden from assistive tech) and the input has `required`/`aria-required`.
- AC-3 Given the password input, when the toggle is pressed (mouse, Enter or Space), then the type switches between password and text, the toggle `aria-pressed` reflects state, its accessible name changes between "Show password" and "Hide password", the toggle has a touch target >= 44 px, and the value is never logged.
- AC-4 Given the segmented control with options (for example 7 / 15 / 30), then it behaves as a radio group: arrow keys move, one option is selected, the selected option is announced, and the default is configurable.
- AC-5 Given a dialog or drawer opens, then focus moves inside, Tab/Shift+Tab are trapped, Escape and the close icon close it, focus returns to the opener, background is inert, and body scroll is locked.
- AC-6 Given a confirmation dialog, then it exposes title, message, destructive and cancel actions, default focus on Cancel, and returns a promise result (`confirmed | cancelled`).
- AC-7 Given a table with sortable columns, then header buttons expose `aria-sort` (ascending/descending/none), sorting is keyboard operable, and rows with `onRowClick` are keyboard focusable (Enter opens).
- AC-8 Given a pager, then page-size buttons 20, 100, 500, 2500 are shown as a group, the active one has `aria-pressed="true"`, and the footer region takes `count`/`total` props (wiring owned by FND-013).
- AC-9 Given file upload, then it accepts click and keyboard activation, shows selected file name/size and a remove control, and surfaces errors passed in (validation logic in FND-016).
- AC-10 Given a timeline, then entries render actor, action, time and optional detail as a list with a visible connector, ordered as supplied (newest first by caller).
- AC-11 Given `prefers-reduced-motion: reduce`, then skeleton shimmer, loader spin, toast and dialog transitions are disabled or replaced by opacity change.
- AC-12 Given light mode only, then no `dark:` classes or theme toggle exist and the document has `color-scheme: light`; contrast of text/background and focus ring meets WCAG AA (4.5:1 text, 3:1 UI).
- AC-13 Given the `/components` page, then every component and state above is shown, the page loads with no console errors, and it is excluded from the sitemap and production indexing (`robots` noindex).
- AC-14 Given a toast, then it auto-dismisses after 5 s unless it is an error, can be dismissed with a button, never stacks more than 3, and the same message is also available inline when specified by the caller.

**Checklist**
- [x] Dev · [x] Labels · [x] Authorization: n/a (presentation only) · [x] Audit: n/a · [x] Notifications: toast/inline feedback only · [x] API adapter: n/a · [x] Accessibility: axe pass on the whole showcase page · [ ] Responsive: 360/768/1280 widths verified (needs a browser pass; layouts use wrapping flex/grid, not measured yet) · [x] Tests written · [x] Docs: TSDoc on exports

**UI labels** (shared; other tasks say "existing: KEY")

| Key | English value | Where used |
| --- | ------------- | ---------- |
| COMMON_BUTTON_SAVE | Save | Dialog footer (FRD 2.4) |
| COMMON_BUTTON_CANCEL | Cancel | Dialog footer |
| COMMON_BUTTON_DELETE | Delete | Dialog footer, edit only |
| COMMON_BUTTON_CLOSE | Close | Viewers, panels |
| COMMON_BUTTON_CONTINUE | Continue | Wizard/forms |
| COMMON_BUTTON_SUBMIT | Submit | Forms |
| COMMON_BUTTON_TRY_AGAIN | Try again | Error states |
| COMMON_BUTTON_CONFIRM | Confirm | Confirmation dialog (proposed) |
| COMMON_DIALOG_CLOSE_ARIA | Close dialog | Dialog "✕" icon |
| COMMON_DRAWER_CLOSE_ARIA | Close panel | Drawer close |
| COMMON_FIELD_REQUIRED_ARIA | required | SR text for asterisk |
| COMMON_PASSWORD_SHOW | Show password | Password toggle (moves from AUTH_SHOW_PASSWORD; AUTH key kept as alias until migrated) |
| COMMON_PASSWORD_HIDE | Hide password | Password toggle |
| COMMON_SELECT_PLACEHOLDER | Select | Default select placeholder |
| COMMON_DATEPICKER_OPEN_ARIA | Choose date | Date picker trigger |
| COMMON_DATEPICKER_CLEAR_ARIA | Clear date | Date picker clear |
| COMMON_SORT_ASC_ARIA | Sorted ascending | Column header |
| COMMON_SORT_DESC_ARIA | Sorted descending | Column header |
| COMMON_SORT_NONE_ARIA | Not sorted. Activate to sort. | Column header |
| COMMON_UPLOAD_CHOOSE_BUTTON | Choose file | File upload |
| COMMON_UPLOAD_REMOVE_ARIA | Remove file | File upload |
| COMMON_LOADING_ARIA | Loading | Loader/skeleton |
| COMMON_TOAST_DISMISS_ARIA | Dismiss notification | Toast |
| COMMON_EMPTY_TITLE | Nothing to show yet. (proposed default) | Empty state fallback |
| COMMON_TIMELINE_ARIA | Activity | Timeline list |

**Test cases**

| TC ID | Type | Pri | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | --- | ------------- | ----- | --------------- | ------ |
| TC-FND-004-01 | Component | P0 | TextField required with error "This field is required." | Submit empty | Error under field; `aria-invalid=true`; `aria-describedby` id matches error; focus on field | AC-1, AC-2 |
| TC-FND-004-02 | Component | P0 | Password field value "Passw0rd1" | Click toggle; press Enter on toggle; press Space | Input type toggles text/password; `aria-pressed` flips; accessible name flips Show/Hide | AC-3 |
| TC-FND-004-03 | Component | P1 | Segmented 7/15/30 default 15 | Tab in; ArrowRight; ArrowLeft x2 | Selection 15 -> 30 -> 15 -> 7; one `aria-checked=true` at a time | AC-4 |
| TC-FND-004-04 | Component | P0 | Dialog with 2 buttons | Open, Tab x5, Shift+Tab, Escape | Focus never leaves dialog; Escape closes; focus back on opener | AC-5 |
| TC-FND-004-05 | Component | P1 | Confirm dialog | Open; press Enter immediately | Cancel has focus and is activated; promise resolves `cancelled` | AC-6 |
| TC-FND-004-06 | Component | P1 | Table with 3 sortable columns | Click "Last updated on" header twice | `aria-sort` goes ascending then descending; others "none" | AC-7 |
| TC-FND-004-07 | Component | P1 | Table `onRowClick` | Tab to a row, press Enter | Row handler fires once | AC-7 |
| TC-FND-004-08 | Component | P1 | Pager sizes | Render with value 20; click 100 | `onChange(100)`; 100 has `aria-pressed=true`, 20 false | AC-8 |
| TC-FND-004-09 | Component | P2 | File upload with error prop | Activate via keyboard; select `a.pdf` | File name shown; remove control works; error prop displayed with `role="alert"` | AC-9 |
| TC-FND-004-10 | Component | P2 | Timeline of 3 entries | Render | `<ol>` of 3 items in supplied order | AC-10 |
| TC-FND-004-11 | A11y | P1 | Emulate `prefers-reduced-motion` | Render skeleton, loader, dialog | No animation/transition applied (computed style) | AC-11 |
| TC-FND-004-12 | A11y | P0 | `/components` page | Run axe on each section; contrast check | 0 serious/critical violations; text >= 4.5:1; focus ring >= 3:1 | AC-12, AC-13 |
| TC-FND-004-13 | Unit | P1 | Source scan | grep `dark:` and theme toggle | 0 matches | AC-12 |
| TC-FND-004-14 | Component | P2 | Toast API | Fire 4 info toasts + 1 error | Max 3 visible; info disappears at 5 s; error stays until dismissed; region `aria-live` | AC-14 |
| TC-FND-004-15 | Manual | P2 | Production build | Open `/components`, check `robots` meta/sitemap | noindex, absent from sitemap | AC-13 |
| TC-FND-004-LBL | Unit | P1 | Catalogue | Render showcase with labels as keys | No English literals; all keys above exist in both files | All |

## Implementation notes

Status: READY FOR REVIEW (branch `feature/platform-foundation`).

- Form wiring: `form-field.tsx` (label, red hidden `*`, `required`, hint, inline error with `role="alert"`, `aria-describedby`, `aria-invalid`). `TextField`, `SelectField`, `TextareaField`, `DatePicker`, `Checkbox` use it. `focusFirstInvalid()` (`src/lib/focus-invalid.ts`) moves focus to the first invalid control; the sign-in form uses it.
- `PasswordField` replaces the hand-rolled toggle in `sign-in-form.tsx` (icon button, 44 px, `aria-pressed`, name flips). `AUTH_SHOW_PASSWORD/AUTH_HIDE_PASSWORD` stay in the catalogue as aliases until nothing references them.
- `Modal` (`modal.tsx`) behind `Dialog` and `Drawer`: portal, focus in (`data-autofocus` first), Tab trap, Escape, focus restore, inert background, scroll lock (`hooks/use-modal-behavior.ts`). It replaces the native `<dialog>` implementation because `showModal` does not lock scroll and is not available in jsdom, so the behaviour could not be tested. `Dialog` props are unchanged except `closeLabel` is now optional.
- `ConfirmProvider`/`useConfirm()` (promise of `confirmed | cancelled`, Cancel has default focus), `ToastProvider`/`useToast()` (max 3, 5 s auto-dismiss except errors, polite live region), `InlineFeedback`. Both providers are mounted in `src/providers/index.tsx`.
- `SegmentedControl` (radiogroup, roving tabindex), `Pager` (20/100/500/2500 with `aria-pressed`, "N of M", optional Previous/Next; URL wiring is FND-013), `SortableTableHead` (`aria-sort` plus hidden status text), `TableRow onRowClick` (focusable, Enter/Space, ignores clicks on inner links/buttons/inputs), `FileUpload` (presentational), `SkeletonTable/Card/Chart`, `Timeline` (`actor`, `dateTime`, `ariaLabel`).
- Reduced motion: global `prefers-reduced-motion` rule in `globals.css` plus `motion-reduce:animate-none` on skeleton and loader.
- `/components` has `robots: noindex` and is not in the sitemap; new showcase sections live in `showcase/design-system-states.tsx`.
- Contrast is asserted in a test from the CSS tokens (text pairs >= 4.5:1, focus ring >= 3:1).
- Deviations / not done: (1) `DatePicker` stays a native `<input type="date">` with `min`/`max`; custom disabled-date lists and a custom keyboard grid are not built (the native control already has a keyboard grid). The planned `COMMON_DATEPICKER_OPEN_ARIA/CLEAR_ARIA` and `COMMON_FIELD_REQUIRED_ARIA` labels were therefore not added (native `required` is announced). (2) `COMMON_TOAST_REGION_ARIA` ("Notifications") was added for the live region. (3) Responsive widths 360/768/1280 have not been checked in a browser. (4) The production-build `robots` check (TC-15) is covered by a source assertion; a manual look at the built page is still advisable. (5) Pager/ConfirmProvider labels use the keys from FND-013's table.
- Tests: `src/components/ui/__tests__/design-system.test.tsx` (TC-FND-004-01..15, LBL), plus `src/test/render.tsx` helper. Existing sign-in label test now matches labels that carry the asterisk. Verified: typecheck, lint (0 errors), labels:check, build, 93 tests pass.

## Update 2026-12-09: Figma component library

The web design system now follows the Figma file "FIXOBESE | COMPONENT LIBRARY" (page "Web components"): primary colour `#325D0E` (Figma `green/g-shade-5`), Figtree font, pill buttons (small 32 / medium 40 / large 48 / extra large 56 px; filled, outline, ghost; hover `#163100`; disabled `#ABBC9D`; loading shows only the spinner), 12 px inputs with 14 px label and footnote (focus border `#171717`, error border red), square 20 px checkbox with a green checked state, and status badges (24 px pill, Soft and Outline, Success / Warning / Danger / Info / Neutral).
- Tokens live in `src/app/globals.css` (grey scale, green, orange, blue, red from the Figma variables).
- Deviation for contrast: Figma red `#F6494C` and orange `#EE7B3C` fail 4.5:1 for text, so text uses `--destructive #C6282B` and `--warning #9A4A12`, while the Figma colours stay on borders (`--danger-border`). The chart orange is `#E0651F` (3:1 against white for the over-target rule), the neutral chart colour `#737373`.
- Also aligned: OTP slots (rounded 12 px, grey border, near-black border when focused), select and textarea (same 12 px field style), date field (uses the same input; native picker). Showcase page shows the extra-large, loading and disabled buttons and the info, danger, neutral and outline badges.
- Update 2026-12-10 (Figma access restored): added `Radio` (green, 20 px), `Dropdown` (40 px trigger, menu card with grey-6 border, 16 px corners, 8 px padding, 40 px items; single or multiple with checkbox items; combobox keyboard pattern), `Calendar` (300 px card, month and year selectors, primary-green selected day, arrow/Home/End/PageUp/PageDown, min/max) and `DateField` (trigger plus calendar, dd/mm/yyyy). Tests TC-FND-004-30..37. The native `DatePicker` stays for forms that prefer the browser picker.
- Not yet aligned: the phone selector with country code, the password field's optional left icon and its medium-weight footnote, and the calendar's exact month/year drop-down look (built from the date card values, not the month and year variants). The sidebar colour (dark green) is still to be confirmed with design.

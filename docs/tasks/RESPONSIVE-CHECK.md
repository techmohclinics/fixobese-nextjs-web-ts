# Responsive check: phone and tablet (2026-12-17)

Decision (see `00-README.md`): every portal screen works from phone to desktop. **Tablets are a supported size**: 768 px wide (portrait) and 1024 px wide (landscape).

## How the layout behaves

| Width | Menu | Content |
| --- | --- | --- |
| 1024 px and wider | Side menu always shown | Full layout |
| 768 to 1023 px (tablet portrait) | Menu button in the top bar opens a drawer | Single column of cards; two columns where the screen defines them |
| Below 768 px (phone) | Same drawer | One column |

Rules every screen follows:
- The page never scrolls sideways. A wide data table scrolls inside its own frame.
- Standard buttons are 40 px high; Trainer marking uses 44 px or more (task TRN AC-8).
- A dialog fits inside the screen and scrolls inside itself.

## Check before marking a task READY FOR REVIEW

1. Open the screen at 360, 768 and 1024 px (browser dev tools, or the script below).
2. No horizontal scroll on the page (`document.documentElement.scrollWidth` equals the window width).
3. Nothing is cut off: titles, buttons and table headers are readable, dialogs open fully.
4. Open each dialog on the screen at 768 px: buttons reachable without scrolling the page. Open the menu drawer and the notifications panel too, then widen the window past 1024 px: the drawer must close.
5. Add the result to the task's progress notes.

Sweep used for this report: sign in with the test account, open every route at each size, record page width against window width, and review screenshots.

## Result of the first full sweep (read only, test account)

| Check | 768 px | 1024 px |
| --- | --- | --- |
| Routes opened | 30 | 30 |
| Page scrolls sideways | 0 | 0 |
| Dialogs checked (Book appointment, Add medication, Upload document) | fit, buttons in view | fit, buttons in view |

Routes covered: Today, Patients (list, new, details with Overview, Profile & settings, Medicines, Activity, Food log and Records tabs, onboarding assessment), Appointments, Counselling sessions, Online visit links, Packages, Diet templates, Consultations, Wellbeing flags, all Prescription masters, Session requests, Exercise masters, Activity settings, Medicine slots, Referrals, Prescribe, Security settings.

Fixed during this work (found at 360 px, same cause would hit tablets with a long table):
- The mobile shell had no column limit, so a wide table stretched the whole page. Now limited (`portal-shell.tsx`).
- The patient header row stretched the page. Now allowed to shrink (`patient-details.tsx`).
- The top bar was too wide on phones. Smaller padding below 640 px.

Notes:
- Wide tables (for example Medications) scroll inside their frame, which is allowed. The last columns are only reached by scrolling the table.
- Tall dialogs (Add medication) scroll inside themselves; the footer buttons stay in view.
- The Care team card on patient details takes half the width at 768 px, leaving empty space beside it. Cosmetic, not changed.
- Two requests timed out on the dev server once and passed on a rerun.

Found by the team in dev-tools at 561 px and 1055 px, then fixed (the script sweep above did not open the menu drawer):
- The mobile menu drawer had no background for the Admin and Endocrinologist look (their side menu is transparent on a navy frame, and the drawer sits outside that frame), so the page showed through and the text overlapped. The drawer now carries the portal theme and a solid background, and its close icon uses the panel's text colour.
- The drawer stayed open when the window was widened past 1024 px, so it covered the side menu. It now closes by itself.
- Lesson for the checklist: open every overlay (menu drawer, notifications panel, dialogs) at 768 px and then widen the window to 1280 px.

Not covered by the sweep: screens the test account cannot open (some masters and Referrals content), and the Dietitian and Personal Trainer portals (not built).

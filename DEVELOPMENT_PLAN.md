# FIXOBESE Staff Portals — Development Plan

Source baseline: Dietitian Portal FRD v1.1 (27 Nov 2026), Endocrinologist Portal FRD v1.2 (30 Nov 2026), Gym Trainer Portal FRD v1.0 (17 Nov 2026), verified against the source .docx files in `BA Docs/` (FRD_Fixobese_Dietitian_Portal, FRD_Fixobese_Endocrinologist_Portal, FRD_Fixobese_Gym_Trainer_Portal). Section 12 holds the FRD-by-FRD detail and gap log added after that comparison.
Status: Planning baseline (revised after FRD gap review; see section 12). ERPNext endpoint contracts are pending and should be added to the API implementation plan when supplied.
Mobile FRDs reviewed (7 documents in `BA Docs/mobile/`); see section 13.
Scope: Phase 1 staff web portals. Patient mobile app behavior is an integration dependency.

## 1. Objectives and delivery approach

Deliver three role-specific portals on the shared FIXOBESE Next.js/TypeScript design system. Share identity, shell, UI primitives, patient read models where permitted, notifications, audit presentation, and reusable list/form patterns. Keep each portal’s sign-in flow, home screen, navigation, data scope, and allowed actions distinct.

Confirm ERPNext contracts and authorization rules first, establish the shared shell and authentication, then deliver portal workflows in patient-safe increments. Gate actions when their backend endpoint is unavailable. Never show a successful save unless the server confirms it.

## 2. Roles, authorization, and data scope

| Role                            | Authentication and scope                                                                                      | Allowed work                                                                                                                                                                                                                            | Restrictions                                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dietitian                       | Staff email/password + WhatsApp OTP; invite only; patients on assigned care teams/clinics                          | Review diet logs; view patient details and prescriptions; comment; create/update macro targets, diet plans and diet templates; join online consults; mark eligible consultations attended                                               | No patient administration, demographics/care-team/OASIS/lab/log editing, prescribing, scheduling, link management, other masters, staff/clinic management, or finance   |
| Endocrinologist                 | Staff email/password + WhatsApp OTP; invite only; patients in assigned clinics                                     | View clinical details, activity and medicine history; prescribe/titrate; action flags; refer; comment; manage five specified masters; record body-fat/muscle readings; assign an existing package; mark eligible consultations attended | No patient administration, scheduling, OASIS/lab/Fittr entry, exercise planning/marking, package CRUD, staff/clinic management, unrelated masters, or finance           |
| Personal Trainer                | Staff email/password + WhatsApp OTP; invite only; one role; trainer-assigned patients at authorized clinics | Work with patients assigned to the trainer at the signed-in clinic; view/add exercises; create/edit/publish plans; mark gym exercises; use existing availability/session-date flows                                                     | No prescription, diet, medical record or patient administration changes; cannot edit/deactivate another author’s exercise; no unassigned patient or other-clinic access |
| Admin / Support and Super-admin | Defined by their own FRDs                                                                                     | Invite/deactivate staff, schedule, manage assignments, clinic entry and shared masters as permitted by central policy                                                                                                                   | Full permissions are outside these three FRDs and must not be inferred here                                                                                             |

### Authorization rules

- Enforce role, active status, clinic, care-team assignment and record scope on the server/API for every read and mutation. Hiding a button is not authorization.
- Enforce one role per staff account and route directly to that role’s portal after authentication. No role, workspace or clinic picker for Dietitian/Endocrinologist.
- Dietitian tracking, personalized targets and plans require a dietitian consult. Patients without one use general RDA guidance and are excluded from Dietitian tracking and personalized writes.
- Endocrinologist access is clinic-scoped; Dietitian access is care-team/assigned-clinic scoped; Trainer access is trainer-assignment and authorized-clinic scoped. Trainer authentication does not include a separate mobile-code or clinic-picker sign-in flow.
- Direct URLs and replayed requests must obey the same rules as UI actions. Avoid disclosing whether an out-of-scope patient exists.
- Package assignment is allowed only for an active package at the patient’s clinic. Package CRUD is not available to Endocrinologists.
- Audit sensitive denied writes where supported. Never log passwords, OTPs, reset/invite tokens, or attachment contents.

## 3. Shared platform foundation

1. Portal shell: light-mode responsive sidebar/top bar, profile and clinic context, role chip, breadcrumbs, avatar, notifications panel, logout/session status, and route loading/error/empty states.
2. UI components: accessible input, password toggle, checkbox, select, date picker, segmented control, chip/badge, tabs, table, pager, sorting, dialog/drawer, confirmation, file upload, timeline, chart wrappers, skeleton/loader, toast/inline feedback, empty state and responsive navigation.
3. Shared patient sections: header, care team, visits, OASIS, labs/body composition, adherence, wellbeing, records, comments/activity, prescriptions and dose history. Compose role-specific actions explicitly.
4. List conventions: case-insensitive ID/name search, default last-updated descending where specified, page sizes 20/100/500/2500 (default 20), record count, accessible row actions, and server-backed filtering/sorting where supported.
5. UI labels — mandatory platform-wide rule: every user-visible string comes from the centralized typed UI-label catalog: page titles, navigation, headings, field labels, placeholders, helper text, buttons, table text, tabs, chips, tags, chart text, validation/API/success messages, toasts, dialogs, empty/loading/error states, accessibility labels, notifications, metadata, and authentication/session messages. Do not hard-code user-facing copy in components, hooks, providers, middleware, route metadata, or API handlers. Use typed interpolation/formatters for dynamic text. Add checks and tests for missing label keys. Use FRD wording as baseline; no localization framework is required now.
6. ERPNext integration: typed API client for server and browser use; centralized environment mapping; session propagation; params/body serialization; response normalization; error mapping; success/error messaging; cancellation/timeouts; loader states. Keep privileged secrets out of client bundles. Add endpoint adapters after contracts are approved.
7. Audit and notifications: render server-generated events. Mutations and required clinical actions record actor, role, action, record and UTC ISO timestamp. Notifications are newest first, mark read on open, and drive the unread bell indicator.
8. Accessibility/responsiveness: keyboard support, visible focus, labels/error association, contrast and reduced motion. Trainer marking must work on phone/tablet; other portals prioritize desktop/laptop with usable smaller-screen navigation.

## 4. Authentication and session workflows

> **Decision (product owner): OTP is delivered by WhatsApp message to the staff member's registered mobile number, for all three portals.** This overrides the Dietitian and Endocrinologist FRDs (§1.2 says SMS) and the Trainer decision below; the BA should update the FRDs. Open items: WhatsApp provider/Business API and approved OTP template, fallback when WhatsApp delivery fails or the number isn't on WhatsApp (e.g. SMS or voice), delivery-failure messaging, and cost/rate limits. Verification screen copy should say WhatsApp instead of SMS; 10-minute expiry, 30-second resend and 6-digit rules are unchanged.

### Dietitian and Endocrinologist

- Invite activation; email/password sign-in; case-insensitive email matching; password policy (8+ characters, at least one letter and number); optional, unticked “Keep me signed in”; WhatsApp 6-digit OTP.
- OTP expires in 10 minutes. Resend is enabled after 30 seconds and invalidates the previous code.
- Forgot password returns the same non-enumerating message for known and unknown emails. Reset token is single-use and expires in 30 minutes. Successful reset clears account lock.
- Five consecutive failures lock the account for 15 minutes. Show remaining attempts before lock. Deactivated and wrong-role accounts use the exact FRD messages. Record failures and locks in the audit trail.
- Idle timeout after 30 minutes regardless of keep-signed-in; discard unsaved form data and show the specified timeout message. Logout ends the session immediately.
- Route authenticated users only to their role portal; reject wrong-role deep links and stale sessions.

### Personal Trainer

> **Decision (confirmed by product owner):** Personal Trainer (the FRD calls this role Gym Trainer) uses the same staff authentication as Dietitian and Endocrinologist. This intentionally overrides Gym Trainer FRD v1.0 §1 (mobile number + location + front-desk code, 12-hour session). The BA should re-issue the Trainer FRD to match; until then the plan, not FRD §1, is authoritative for Trainer sign-in.

- Use the same staff invite and authentication flow as Dietitian and Endocrinologist: work email and password, WhatsApp 6-digit OTP, forgot/reset password, invite activation, lockout rules, and 30-minute idle timeout.
- Trainer authorization remains scoped to assigned patients and authorized clinics after sign-in. Do not show a clinic/workspace picker during authentication; derive clinic access from account/session assignments.
- FRD v1.0 items dropped by this decision: the mobile-number/code-to-front-desk flow, 12-hour location-bound session, code-request lockout, and trainer-specific code-revocation flow. Standard account deactivation/session revocation applies.

## 5. Portal workstreams and detailed tasks

### A. Dietitian Portal

1. Diet Tracking home: period selector 7/15/30 (default 15; period ends yesterday); consult-qualified patients only; summary table (Patient+FXO-NNNN, Days Logged 'n/N', Avg Calories vs Target, On Target ±10%, Over >10%, Photo Logs, From Plan 'x / y' or '—', Status) and first-row selection; status thresholds >=80%, 50–79%, <50%; selected-patient review panel (title/subtitle, status badge, 'Adjust plan' button to Macro Targets, four tiles: avg calories, days on target, days over, avg protein); calorie chart (consumed solid, target dashed, red dot >10% over, line break and '·' on no-log days, hover 'Ddd DD Mon: N kcal', legend) and four macro charts (protein/carbs/fat/fibre with 'avg x / y g' titles); newest-first daily log (Date, Entries, Photos, Calories, P/C/F/Fibre, vs Target: On target green / Over N red / No log grey). Use target effective dates so historical days retain the target that applied then. Food logs are read-only.
2. My Patients and Patient Details: care-team scoped list; one-active-at-a-time chips All/Onboarding pending/Onboarding complete/Active/Inactive/Flagged; columns Full Name+ID, Onboarding badge (complete green / Pending clinic 6–7 amber / Awaiting patient N/5 grey), Score % + band, Status, Next Visit, Flag; empty state 'No patients match these filters.'; footer 'N of M · clinic'; shared details (header, care team, upcoming visits, OASIS, labs, adherence, wellbeing, records, comments/activity) and view-only prescriptions (RX PDF chips + viewer with Download/Close, current medicines, 'View only — so you know' card). Diet Plan card (status, last published, 'Open plan') is read-only for non-dietitians. No add patient or clinical-data editing; comment box rejects empty ('Type a comment first').
3. Consultations: Today and Upcoming lists; columns When/Duration, Patient+context ('Follow-up 3 of 7', 'Free dietitian consult'), Mode·Join, Status (relative time/'Due now'/Attended); link-pending state; safe external Meet/Zoom new-tab behavior; join writes 'Joined the online consult with <patient>' to activity; Open goes to Macro Targets; mark attended only for today/past, no Dietitian undo (Admin corrects); marking the free first consult attended triggers the patient-app 7-visit follow-up offer (integration dependency); empty states 'No consultations today.' / 'No upcoming consultations.'
4. Macro Targets: patient selector and consult gate; five bounded integer fields (kcal 800–4000, protein 20–300 g, carbs 20–500 g, fat 10–200 g, fibre 5–80 g; ranges pending client confirmation); 4/4/9-derived calorie soft warning when difference exceeds 15%; template Apply shows 'Template applied — review, then save' and does not persist until Save; save blocked for non-consult patients with 'Book a dietitian consult first — this patient uses the general RDA guide.'; record actor/date; effective-dated targets; app-update feedback; 'Targets saved · patient app updated' toast plus activity entry; Last 7 Days bar chart (Mon–Sun, target line, red bars >10% over) and Recent Log ('Poha (1 plate) · 270 kcal · P 6 g'; empty 'No food logged yet.').
5. Diet Plans: consult-gated list (Patient+ID, Plan Status Not set/Draft/Published, Last Published, Daily Calories 'x / target', Open; filters All/Not set/Draft/Published + search) and builder; plan name optional; read-only daily targets with 'Edit targets' link; meal target = daily calories × slot share and per-meal '<planned> of <target> Cal'; foods have mandatory Measure from API (katori/plate/piece/cup); day totals vs targets incl. fibre; Copy Day To / Copy Meal To; publish notifies patient 'Your diet plan was updated by <dietitian>' (if patient setting on) and writes activity; publish blocked 'Save macro targets first.'; name <=60 characters; start date today/future (default today); saved targets prerequisite to publish; same-every-day default or Mon–Sun mode; configured Meal-slots-master order (Early morning, Breakfast, Mid morning, Lunch, Evening, Dinner, Bedtime) and patient-specific editable times; Bon Happetee search from 2 characters; quantity >0 with <=2 decimals; nutrition read-only; optional note <=100 characters; maximum 15 items per meal; reorder/remove/copy day/meal; each published day needs an item; daily calorie warning over 10%; draft/publish/version history. Editing a published plan creates a draft; the existing published plan remains active until republish. Logged food retains saved values.
6. Diet Templates Master: shared with Admin/Super-admin, appears immediately in Apply Template; list columns ID(name)/kcal/P/C/F/Fibre, footer 'Used in the dietitian's macro targets · N records', empty 'No diet templates yet.'; unique name <=60 ('A record with this name already exists.'); target validation same ranges as macro targets; add/edit/delete confirmation; deleting does not change patient targets; audit actor.
7. Notifications panel (newest first, row = title/one-liner/time HH:MM or DD MMM, click opens target and marks read, empty 'No notifications yet.'): assignment/referral, visit booked/moved/cancelled, online link change, 15-day review due, no logs for three days, plan request, and plan unpublished three days after consult. Sidebar groups: Diet tracking (home), My patients, Nutrition (Consultations, Macro targets, Diet plans), Masters (Diet templates); profile card shows clinic open/closed status and assigned clinics.

### B. Endocrinologist Portal

1. My Patients: assigned-clinic list (care team auto-filled from clinic-linked doctors), same columns/chips as Dietitian list; score bands Minimal/Low green, Moderate blue, High amber, Very high red; no add patient. Sidebar: My Patients (home); Clinical (Consultations, Prescribe & titrate, Wellbeing flags, Referrals); Masters (Medications, Dosage forms, Prescription dosage, Prescription duration, Lab tests).
2. Shared Patient Details (opens on Overview; header has Prescribe & Titrate button): Overview/Activity/Medicines tabs. OASIS card: status, score 0–100 + band, onboarded/re-take dates and next mandatory re-take (3 months), 7 domain bars (max 15/11/18/14/19/20/24; green ≤25%, orange ≤50%, red >50%), score-over-time table + line chart. Labs table last 3 months with sparklines. Activity tab (view-only) sub-views: Today (date picker, set-by-set log, trainer note), Week grid, Plan + Past plans, Personal Plan, Progress. Medicines tab: Summary (ongoing, next dose, last RX, ending soon), Schedule (date picker, prev/next/Today, slot groups, weekly day only), Dose History (All/Ongoing/Finished/Stopped chips, step rows with labels, 'Starts DD MMM', current highlighted). Package section: current package, usage rows, Assign Package (active packages of patient's clinic + start date, read-only end date, both mandatory). Adherence shows Diet and Activity only. care team, visits, OASIS, labs/body composition, adherence, wellbeing, records, comments/activity, prescriptions and dose history. Permit only specified body-fat/muscle reading capture (body fat 3–70%; muscle mass 10–70%; one decimal). Activity is view-only. Do not edit OASIS/labs/Fittr. Permit assignment of an existing clinic package only.
3. Consultations: Today/Upcoming; safe join; open patient; mark attended only today/past, irreversible to this role.
4. Prescribe & Titrate: scoped patient selector; dynamic rows from medication/dosage form/strength/dosage/duration/when-to-take masters; weekly day only for weekly dosage; per-row change type and stop reason; instructions <=200; start date today−7 through today+60; optional note <=1000; one PDF/JPG/PNG attachment <=10MB. Validate required row fields, unique medicine per prescription, ongoing-course rules and Stop reason. Issue is immutable and creates sequential RX ID, PDF, dose steps, activity and patient notifications. Overlap ends prior step the day before new start; Stop ends on start date. Preserve dose history.
5. Wellbeing Flags: clinic-scoped open flags (columns Patient+clinic with 'Escalated by front desk' badge, Entry e.g. 'Persistent nausea · 3 days', Hunger/Mood, Since, Current Medication with dose step; empty 'No open wellbeing flags.'); review patient; mark actioned clears the flag from this list, patient list and admin Flags queue and writes 'Actioned the wellbeing flag for <patient> (<flag>)'.
6. Referrals: one card per patient with score/band/onboarding and top three OASIS domains; checkboxes Dietitian, Personal trainer, Psychologist; preselect current referrals; allow empty selection to clear referrals; save writes 'Referred <patient> to <consultants>' to activity and unlocks those calendars in the patient app.
7. Masters: CRUD for Medications, Dosage Forms, Prescription Dosage (child time rows/app label/weekly), Prescription Duration (unique number+period), Lab Tests (one-to-one OASIS mapping). Inactive medications remain in history and cannot be prescribed. Endocrinologist FRD marks in-use master deletion policy pending confirmation; until decided, use a safe archive/deactivate path rather than destructive deletion.
8. Notifications: new/escalated flag, visit change, online-link update, patient assignment, new lab/body composition entry, clinic-issued prescription.

### C. Personal Trainer Portal (source: Gym Trainer Portal FRD)

1. Today and alerts: patients with workout or session today; focus, progress and plan status; mark/open actions; alerts for ending/finished/no plan/inactivity/session request/Admin edits; dismissed alerts remain in history; correct empty state.
2. My Patients: assigned-at-location only; search name/mobile/ID; plan-status/session-this-week filters; plan dates/week/last-seven-day adherence/last activity/status; create plan only without a running plan.
3. Workout page (tabs Today, Plan, Personal Plan, Progress): header (patient, clinic, care team, health notes = view-only current prescriptions, current plan badge, Create/Edit plan, Mark exercises); Today tab with date picker, trainer exercises (status Done/Not done/Pending, marked by You/Patient, time) then personal exercises 'Set by patient', row click opens set-by-set log; Plan tab W1–Wn read-only with Past plans and completion; Personal Plan view-only with 'Copy into plan'; Progress tab: Mon–Sun week grid (tick/dash/'Rest'), per-week and overall completion, highest-weight-per-session line for weight exercises.
4. Plan Builder (opens from sidebar, My Patients or workout page; patient pre-filled; weeks W1–Wn tabs, Mon–Sun rows, collapsed day summary 'Lower body & core · 4 exercises'; focus from Workout focus master; four tracking types Sets×reps, Sets×reps+weight, Reps only, Duration; sets 1–10; exercise picker searches name/body part/type, multi-select; fields pre-filled from library default targets; 'Start from' radio Blank/Copy patient's last plan/Copy from another patient; default length = Super-admin default (4); 'Increase by' +reps/+kg on copied week; push on publish/edit): assigned patient; name <=40; start date defaults next Monday or after current plan, not past and no overlap; 1–12 weeks/default configured; calculated end; blank/copy-last/copy-other plan; workout/rest days; mandatory focus/exercise; max 15 exercises/day; tracking-dependent required sets/reps/weight/duration; plan reps 1–200, weight 0–300 kg to one decimal, duration 1 minute–5 hours, note <=300; active library items only; reorder; copy day/week and increase reps/kg; draft/preview/publish validation. Published edits apply today/future with past read-only and today’s marking preserved; end with reason; extend 1–4 weeks; Admin edits attributed and alert trainer.
5. Exercise Library (same Exercises master as Admin): columns Exercise, Body part, Type, Tracking, Default target, Equipment, Shown to patients, Added by; search by name, filter body part/type/tracking; view description and demo video link; add unique exercise (name, body part, type, tracking, default target; also from plan builder '+ New exercise') with 'Added by <trainer>' visible to Admin; trainer cannot edit/deactivate another author’s exercise; Admin/Super-admin control patient visibility.
6. Marking: responsive phone/tablet flow; today or permitted backdated dates only; no future date; trainer exercises before personal; prefilled sets, max 10; reps 0–200, weight 0–300 one decimal, duration; mark-all; require one checked set; trainer mark replaces patient-visible mark but keeps patient version in history; undo trainer mark only through end of same local day.
7. Availability/session dates: link existing E1/E2 flows unchanged; session-request alert has an 'Add session date' shortcut to Session dates.
8. Notifications and patient push events: patient assigned (alert + new My Patients row; patient sees trainer name); plan published (patient push 'Your new workout plan is ready'); plan edited by trainer/Admin ('Your trainer updated your plan'; Admin edit shows 'Edited by <name> (Admin)' alert to trainer); trainer marking (patient sees 'Marked by trainer' tag + 'Your trainer ticked this at the gym' banner); plan ending soon (alert + patient push on warning day); plan finished with no new plan ('Workout plan has finished' screen); patient inactive; session request (patient confirmation toast).
9. Sidebar and Today details: menu Today, My patients, Plan builder, Exercise library, Weekly availability, Session dates. Today columns Patient (name/age/gender, 'Session today' tag + time), Day focus or 'Rest day', Progress 'x / y' ring (grey 0%, yellow 1–99%, blue 100%), Plan badge, Mark exercises, Open. Empty state 'Nothing planned for today.' My Patients empty state 'No patients are assigned to you at this clinic yet.'; status badges Active green, Ending soon amber, Finished grey, No plan red; drafts show as 'Draft'; columns include Week 'Week 3 of 4' and Last 7 days % with per-day bars (rest days excluded).

## 6. Cross-portal edge cases

- Expired/used invite, reset token, or OTP; resend races; duplicate OTP; concurrent lockout attempts; deactivation during session; revocation while marking.
- Double submit, timeout after server commit, retry/idempotency, partial save, lost network, session expiry during unsaved form, stale-data conflict.
- Cross-role/clinic direct access; care-team reassignment while a page is open; role changes; deactivated reference masters still used by history.
- Empty lists/filter results, optional missing fields, timezone and day-boundary behavior, 30-minute idle timeout, today/yesterday chart boundaries, month/year rollover, leap day and server/local timezone differences.
- Diet publish without targets, empty meal/day, changed template after apply, changed food measure, nutrition API outage, duplicate foods, rounding and soft warnings.
- Prescription invalid combinations (Start on ongoing, titration without ongoing, Stop without reason, duplicate medicine, overlap, inactive medicine, missing dosage/time, missing weekly day); PDF failure after save; duplicate RX numbering; file boundaries/interrupted upload.
- Exercise overlap, inactive exercise, tracking-specific invalid fields, edit on workout day, backdate cutoff, no checked sets, extra-set cap, duplicate mark, patient mark replacement/history, undo cutoff, timezone boundary.
- Audit failure, duplicate/out-of-order notifications, unavailable notification target, read-state race, untrusted external meeting URL.
- Use exact FRD messages. Never leak account existence during reset, patient existence outside scope, or clinical details into logs.

## 7. ERPNext API implementation plan

When endpoints arrive, document URL/method, authentication/session model, request/response schema, pagination/filter/sort, permission enforcement, error codes, rate limits, idempotency, audit behavior, notifications and sandbox fixtures. Review the contract matrix with the ERPNext owner before implementation.

| Capability      | Operations and contract questions                                                                                                                                                 |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity        | Invite activation, login, OTP send/verify/resend, lockout counters, reset request/consume, logout/session renewal, role/active state, session revocation on deactivation |
| Patients/access | Scoped patient list/search, detail sections, care-team/clinic scope, package availability/assignment, comments, activity, records and attachments                                 |
| Visits          | Today/upcoming, validated online URL, join event, mark attended/admin correction, link-change notification                                                                        |
| Diet            | Food logs and historical targets, period aggregates, effective-dated macro targets, templates, Bon Happetee search/nutrition, plan draft/publish/version and patient notification |
| Clinical        | Medicines/dose history, prescription issue/idempotency/RX numbering/PDF, upload, stop/titration rules, flags/action, referrals, readings, five masters, OASIS-mapped labs         |
| Trainer         | Trainer-clinic assignment/authorization scope, assignment, plans/versions, library, marking history/replacement/undo, backdate window, alerts, weekly availability/session dates     |
| Platform        | Notifications/read state, audit semantics, error envelope, pagination limits and UTC timestamps                                                                                   |

Use typed DTOs and runtime parsing at trust boundaries. Normalize validation, forbidden, not-found, conflict, locked, expired, rate-limited, network and server errors. Add cancellation/timeouts. Retry only idempotent requests. Separate UI domain models from ERPNext transport documents. Never log sensitive payloads.

## 8. Automation and quality plan

Create automated tests as workflows and API contracts become implementable. Run unit, component, integration, authorization and end-to-end suites in CI using synthetic patients and deterministic clock/OTP/API fixtures; never use production health data.

- Unit: validators and exact messages; email normalization/password rules; lockout; OTP expiry/resend; periods ending yesterday; status thresholds; calorie warnings; effective-date lookup; duration/calendar-month calculation; dose overlap/status; OASIS display mapping; exercise progress/date windows.
- Component: required/error states, password reveal, OTP focus/paste, resend timer, table search/sort/pager/empty state, dialog cancel/save, file type/size, chart gaps, notification read state, responsive marking.
- API integration: adapters against ERPNext contracts; pagination; normalized errors; abort/timeout; 401/403/409/429/5xx; idempotency/double submit; upload/PDF failures.
- Authorization: every route/action against role matrix; clinic/care-team/trainer isolation; direct read-only write attempts; cross-portal access; deactivated/wrong-role accounts; no scope leaks.
- Diet E2E: sign-in/OTP; forgot/reset/invite; 7/15/30 review; no-consult exclusion; targets/template/warning/effective date; draft/publish/version; consultations; template uniqueness/delete; timeout.
- Endocrinologist E2E: sign-in/OTP; patient filters/details; valid/invalid prescription combinations; PDF; titration/stop/history; flags/referrals; master uniqueness/OASIS mapping; package assignment only; audit/notification.
- Trainer E2E: staff email/password + OTP sign-in and lockout; clinic and assignment scope; deactivation/session revocation; build/copy/preview/publish/edit/end/extend plan; phone marking and set limits; patient mark replacement/history/undo cutoff; library permissions; alerts/backdating.
- Accessibility/regression: keyboard and screen-reader labels for critical forms, focus trapping/restoration, contrast, responsive breakpoints, visual snapshots of shell and component showcase.

Release gates: high-risk workflow and permission E2E cases pass; no build/type/lint errors; ERPNext contract tests pass in test environment; audit/notifications verified; product owner accepts remaining FRD assumptions.

## 9. Delivery sequence and portal-wise work packages

1. P0 — Decisions/contracts: ERPNext API ownership/contracts, authorization source of truth, portal URLs, role/clinic assignment, timezone, audit, OTP delivery, sandbox and FRD questions.
2. P1 — Foundation: typed API client/error handling, env mapping, labels, theme/components, shell, auth/session, route guards, audit/notification primitives.
3. P2 — Shared patient surfaces: scoped lists, shared details, comments/activity, records, visits, role-specific action composition and tests.
4. P3 — Endocrinologist: masters → patient details → flags/referrals → prescriptions/dose history/PDF → consultations/package assignment.
5. P4 — Dietitian: Diet Tracking → templates/targets → plan builder/publish/version → consultations/notifications.
6. P5 — Trainer (auth is shared with P1): access scope → Today/My Patients → exercise library → plan builder → marking → progress/alerts; validate phone/tablet use.
7. P6 — Hardening/release: role/access matrix, edge cases, accessibility, performance at largest page size, monitoring, runbook and UAT.

Each work package includes UX/labels, permission acceptance criteria, UI, API adapter/contract tests, audit/notification checks, automated tests and product/clinical acceptance. Estimate after API contracts and team capacity are known; the FRDs do not provide enough data for reliable effort estimates.

## 10. Open decisions

- ~~Personal Trainer authentication~~ Resolved: same as Dietitian/Endocrinologist. Remaining: Trainer FRD v1.0 §1 must be updated by the BA, and Trainer clinic context is derived from account assignments (no location picker).
- Gym Trainer FRD v1.0 has no Phase 2 / permissions section and no version-history rationale; confirm Trainer scope boundaries with the BA.
- Trainer-facing Super-admin settings the FRD references but does not define here: Default plan length (4), 'Ending soon' warning period, inactivity-alert day count, back-dated marking window. Needed from Admin Activity & Exercise FRD.
- ~~Role naming~~ Resolved: UI labels are **Dietitian** and **Personal trainer** everywhere (role chip, care team, navigation, referral checkbox, notifications). Source FRDs say 'Gym coach' / 'Gym trainer' / 'Nutritionist'; the label catalogue maps them, and the BA should align the FRDs.
- Dietitian FRD §3.2 shows an On Target band of ±10% but status thresholds are on days logged; confirm 'Photo Logs' and 'From Plan' calculations with the BA.
- Confirm Dietitian macro ranges with the client’s dietitian; FRD labels them proposed defaults.
- Confirm whether an in-use clinical master can be deleted or must be renamed/archived (pending in Endocrinologist FRD).
- Confirm whether medication adherence remains absent from Patient Details (pending in FRD).
- Clarify Dietitian general-RDA/counsellor monthly diet-gaps ownership and workflow.
- Confirm clinic timezone, idle timer activity definition, trainer undo cutoff and source for backdated marking window.
- Confirm WhatsApp OTP provider, template approval and fallback channel (section 4).
- Confirm whether identity/invite/OTP/lockout/audit are ERPNext-owned or use another identity service.
- Confirm ERPNext error envelope, pagination limits (including page size 2500), concurrent edit behavior and sequential RX numbering.
- Confirm shared-master clinic boundaries, attachment/PDF storage/access and clinical audit retention.
- Obtain E1/E2 weekly availability/session-date specifications and Admin Activity & Exercise FRD before Trainer implementation.
- Confirm referral destinations, patient consent/push settings and patient-app notification contract.

## 11. Definition of ready and done

Ready: approved designs and UI labels; role/clinic/care-team rules; endpoint contracts/error semantics; representative fixtures; owner assigned for open decisions.

Done: FRD acceptance criteria implemented; server-enforced authorization; expected audit/notifications; automated tests pass; accessible responsive UI; endpoint mapping and operational failure behavior documented; no unresolved blocker hidden behind a success state.

## 12. FRD comparison and gap log

Method: each FRD's sections were compared line by line to this plan. Items below were missing or too vague and have been folded into sections 3, 5 and 10 above; the list is kept for traceability. Three further FRDs in `BA Docs/` (Admin Activity & Exercise, Admin Medicines & Dose Titration, Admin Records Food, Admin & Super-admin Portal, Appointment Booking, Home/Profile/Settings) were not reviewed here but own the settings and masters these portals consume.

### 12.1 Conflicts (decision needed)

| # | Item | FRD says | Plan says | Action |
| - | ---- | -------- | --------- | ------ |
| 1 | Trainer sign-in | Mobile + location + front-desk code (FRD v1.0) | Same as other portals (decided) | Resolved; BA to update FRD |
| 2 | Trainer clinic context | Location chosen at sign-in | Derived from assignments, no picker | Same decision as #1 |
| 3 | In-use master deletion (Endo FRD §11) | Cannot be deleted, only renamed (pending) | Archive/deactivate | Plan is safer; confirm |
| 4 | Role naming | 'Gym coach' / 'Gym trainer' / 'Nutritionist' in FRDs | 'Personal trainer' and 'Dietitian' (decided) | Resolved in label catalogue; BA to align FRDs |

### 12.2 Dietitian FRD gaps added

- Diet Tracking summary-table columns, review-panel tiles/button, chart rendering rules and daily-log columns (section 5.A.1).
- Patient list badge taxonomy, filter chip exclusivity, empty states and footer (5.A.2).
- Consultation columns, activity logging on Join, follow-up-series trigger on first-consult attended (5.A.3).
- Macro ranges, template-apply feedback, blocked-save message, Last 7 Days chart and Recent Log (5.A.4).
- Diet Plans list/status/filters, meal-slot share targets, Measure field, copy meal, publish notification and messages (5.A.5).
- Diet template list/footer/empty state (5.A.6); notifications panel behaviour and sidebar structure (5.A.7).
- Not in plan and still to decide: patient-app behaviour in FRD §10 (personalised vs general RDA view, diet adherence = planned meals logged ÷ planned meals) is a mobile-app dependency; counsellor monthly diet-gaps view is out of this portal's scope.
- Phase-2 style exclusions stated in the FRD: no finance/billing/package features for Dietitian; no meal creation in-platform (links pasted by front desk); no clinic food master (Bon Happetee only).

### 12.3 Endocrinologist FRD gaps added

- Sidebar structure, score-band colours, Patient Details tab composition, OASIS card contents (domain maxima, colour thresholds, re-take dates, score history), labs table (5.B.1–2).
- Activity tab sub-views; Medicines tab summary/schedule/dose-history details; Package card and Assign Package fields (5.B.2).
- Referral options (Dietitian, Personal trainer, Psychologist) and activity entry; flag list columns and escalation badge (5.B.5–6).
- Still only partly captured in section 5.B.4 and 5.B.7 and must be read from the FRD during build: change-type auto-preselection (higher strength→Step-up, lower→Step-down, equal→Maintain, none→Start), Stop reason options (Course completed, Side effects, Not effective, Patient request, Other); end date = start + duration (calendar months, hour-based = one day); prescription PDF contents (§6.6) and viewer/download name RX-YYYY-NNNN.pdf; patient push messages 'New prescription from <clinic>' and 'Your <medicine> dose changes to <dose> today'; exact error strings; master dialog fields (Medications: unique name ≤100, generic name, strengths, default dosage/duration, app label ≤30, default When to take mandatory, status; Dosage: unique name, strength+time child rows, app label ≤30, weekly flag, read-only slot per time row; Duration: whole number ≥1 + Hour/Day/Week/Month, ID '<n> <period>'; Lab test: unit, normal range, OASIS field one-to-one among hba1c, fasting_glucose, fasting_insulin, alt, tg, hdl, crp, tsh, uric_acid, egfr).
- Phase 2 exclusions to document as out of scope: OCR/automatic report reading, native in-app video, ABDM/ABHA, pharmacy ordering/payments, medication allergy/interaction alerts, dose-taken tracking, wearable sync.

### 12.4 Gym Trainer FRD gaps added

- Navigation, Today columns and ring colours, alert list and empty states (5.C.1, 5.C.9).
- My Patients columns including Week, Last 7 days bars, Draft status and badge colours (5.C.2).
- Workout page tab structure and Progress tab content (5.C.3).
- Plan builder: tracking types, sets 1–10, start-from options, new-exercise inline add, increase-by, push notifications, default plan length (5.C.4).
- Exercise library columns, filters and visibility rule (5.C.5).
- Trainer notification matrix (5.C.8).
- Settings owned by Super-admin and needed before build: default plan length, Ending soon period, inactivity day count, back-dated marking window, Workout focus master (section 10).

## 13. Mobile FRD cross-check (patient app dependencies)

Reviewed: Activity & Exercise (v1.0, 20 Nov), Food Tracking (v1.1, 27 Nov), Patient Medicines (v1.0, 23 Nov) in full; Appointment Booking, Home/Health Data/Wellbeing/Profile, Onboarding and Records by targeted search. The portals are the staff side of these flows, so these items are contracts the portal must honour.

### 13.1 Mismatches between mobile and portal FRDs (decide which wins)

| # | Topic | Mobile FRD | Portal FRD / plan | Suggested handling |
| - | ----- | ---------- | ----------------- | ------------------ |
| 1 | Marking weight precision | Reps whole; weight whole numbers and halves (0 or more) | Trainer weight 0–300 to one decimal | Confirm; store one decimal, patient input stricter |
| 2 | Trainer-marked banner | 'Your trainer marked this at the gym' | 'Your trainer ticked this at the gym' | Use one string in the shared label catalogue |
| 3 | Undo window | Configurable 'Undo window' in Activity settings (Super-admin) | Trainer undo until end of same local day | Read from settings, default end of day |
| 4 | Back-dated marking | Default 2 days (yesterday, day before), configurable | 'Permitted backdated dates' from Super-admin setting | Same setting; default 2 days |
| 5 | Dose-history status filters | All / Ongoing / Finished (stopped sits under Finished) | Endo FRD adds a Stopped chip | Keep portal chip; map Stopped from stop events |
| 6 | Role wording | 'Nutritionist', 'personal trainer' | 'Dietitian', 'Gym trainer' | Decided: 'Dietitian' and 'Personal trainer' in all portal UI; map 'Nutritionist'/'Gym coach'/'Gym trainer' in label catalogue |
| 7 | Rest-day wording | 'Rest day · nothing assigned' | Same | No change |
| 8 | Patient sign-in OTP | 4-digit code by SMS | Staff: 6-digit by WhatsApp (decided) | Separate flows; do not share components blindly |

### 13.2 Patient-facing events the portal must trigger (add to notification/API contracts)

- Workout: publish ('Your new workout plan is ready'), edit ('Your trainer updated your plan'), ending-soon push on the warning day, finished state, trainer name change, 'Marked by trainer' tag.
- Diet: 'Your diet plan was updated by <dietitian>' (respects the patient's Diet plan updates setting); the app hides the plan card until published and shows 'Your diet plan is on its way' meanwhile.
- Medicines: 'New prescription from <clinic>'; 'Your <medicine> dose changes to <dose> today' on the step start date (scheduled, not issue-time); **'<medicine> has been stopped by your doctor'** (a Stop line; not in the Endocrinologist FRD); 'New document from your clinic: <name>' when a prescription or upload is added.
- OASIS: 'Your OASIS score is complete' when clinic modules (body composition, labs) are first entered; later entries move the patient's score and band.
- Package: assigning a package starts the 7-days-before-end 'Your package ends in 7 days' reminder.
- All pushes obey the patient's notification category settings, but always appear under the app bell. The portal records the event; delivery is a backend/ERPNext concern. Confirm who sends scheduled pushes (dose changes, ending-soon).

### 13.3 Rules that shape portal logic

- Food status bands (Completed 90–110%, Above >110%, In progress 25–89% today, Incomplete <25% today or <90% past day) are the patient-app colours. The Dietitian portal uses separate rules (±10% on target; Committed/Partly/Not logging by days logged); keep both and do not reuse the app colours for portal badges.
- Meal slots (seven, with share of daily calories and default times) come from the Super-admin Meal slots master: the plan builder reads it; it does not define it. Meal target = daily calories × share, rounded to whole Cal.
- 'Logged from the Diet plan' is a log source, and feeds the dietitian's From Plan metric. Custom foods are patient-only; staff may flag unrealistic ones.
- Day progress = done ÷ trainer exercises × 100 rounded; personal exercises are excluded; a trainer exercise is done when saved with at least one set ticked; one marking per exercise per date; trainer replaces patient and the patient version stays in history; trainer edits apply today and later and keep existing marks.
- Patient personal workout plan is switched on/off by Admin; the trainer portal only views and copies from it.
- Medicine rules: step dates use calendar months; ongoing = latest step ends today or later and not stopped; finished medicines stay for the Medication settings period; no dose-taken tracking in the app (consistent with the Endocrinologist FRD pending item).
- Wellbeing flag source: mood 'Very bad' or a side effect flagged in the Complications master saves the log and creates the endocrinologist flag.
- Package contents are visits plus trial sessions (nutritionist, personal trainer); no prices anywhere. The patient sees remaining visits and the end date.
- Appointments: the clinic books first sessions after the counselling session; meeting links are pasted by staff and the patient is notified; the clinic cannot be bypassed for cancelling clinic-booked visits.

### 13.4 Impact on the plan

- Section 7 API table: add 'scheduled patient events' (dose-change push, ending-soon, package-ending) and 'meal slots / Activity settings / Medication settings' read endpoints.
- Section 10: confirm items 1–4 above and who owns scheduled pushes.
- Test plan: add cases for the stop-medicine push, step-start-date push, backdated window boundary (day N and N+1), undo cutoff at local midnight, and diet-plan-hidden-until-published patient state.

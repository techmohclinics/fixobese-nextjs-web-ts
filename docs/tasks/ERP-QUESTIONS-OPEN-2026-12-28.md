# Questions and gaps for the ERP team (2026-12-28)

From the web team. Part 1 is the 23 Dec list (`ERP-QUESTIONS-OPEN-2026-12-23.md`, questions 2 to 54) with nothing answered since. Part 2 is new: what we found while finishing the Personal trainer, Dietitian and hardening work. Question numbers continue from 55. Questions marked (product) are for Dhruv.

Most useful first: 2 (capability codes), 55 (a test ERP; it blocks every end-to-end suite), 56 (the trainer cannot edit the exercise they added), 15 (bucket CORS and a test patient), 6 and 7 (prescription PDF and notification events).

## Part 1. Still open from 23 Dec (unchanged numbers)

| Area | Questions |
| --- | --- |
| Endocrinologist | 2 capability codes per page, 6 prescription PDF (who makes it, RX number reset, gaps), 7 prescription push events and the Endocrinologist feed, and an audit entry for an issued prescription |
| Proposed by the ERP team, need dates | 9 `clinic_name` on `session_requests`, `city` on `portal.me.get` and `portal.patient.clinics`; 11 `used_by_active_count` on body parts; 15 bucket CORS and a test patient; 16 session dates and trainer availability (E2, E3) |
| Contract | 17 `activity_adherence` shape; 18 issued prescriptions keep their snapshot; 19 dosage duplicate time, strength format and length; 20 package start-date range, month end rule, replace or add; 21 stop lines (Dosage and Duration optional, "Other" text, same-day stop); 22 overlapping scheduled steps; 23 flag mood values; 25 clinic timezone; 26 opening a patient-uploaded file; 27 free booking slots (B36) |
| Product (Dhruv) | 28 Gym Trainer `comment.view`; 29 `session_request.new` for clinic admins when a trainer exists; 32 lab values place; 33 author deleting own comment; 34 "Current" badge with Ongoing/Finished/Stopped; 47 sign-in email placeholder domain |
| Dietitian | 49 meal slots for a patient with no plan |
| Personal trainer | 50 session today and rest days on Today; 51 alert fields for `ending_soon` and a dismissal history; 52 undo of a marking that replaced the patient's; 53 Idempotency-Key on `mark_exercise` and `undo_marking`, and the patient's "Marked by trainer" notice; 54 `window_days` in `exercise_day` |

## Part 2. New since 23 Dec

### J. Test environment (blocks all end-to-end suites)

55. **A test ERP for the web team.** TRN-032, DIE-030, END-031 and HRD-007 (the journey suites) and HRD-008 (contract tests) cannot run without it. We need: a test site with synthetic users for each role (Dietitian, Endocrinologist, Personal trainer, Admin) and synthetic patients in and out of each scope; a way to fix the clock (a settable "today"); a known one-time code for sign-in (or a switch that turns WhatsApp off for test users); and a reset of the data between runs. Can this be provided, and when? Until then we have only unit and route tests, and nothing has been checked against the real ERP.

### K. Exercise library (trainer)

56. **The trainer cannot edit or deactivate an exercise they added.** `add_exercise` saves the exercise and the guide says the trainer cannot change it afterwards. The Trainer FRD (and our TRN-012/013) says a trainer can edit and deactivate their own exercises but not another author's. Is "no edit for the trainer" intended, or will `save_exercise` / `deactivate_exercise` for the author be added? Until then a typo in a name can only be fixed by Admin.
57. **Name length.** The FRD says 80 characters; the ERP's limit is 60. We use 60. Please confirm.
58. **Double submit on `add_exercise`.** It takes no Idempotency-Key, so a retry after a lost answer can create a second exercise (the ERP stops the same name, but a name typed slightly differently is not caught). Can it take the key?
59. **Image rules.** `add_exercise` needs 1 to 10 images. Please confirm the allowed types and size (we accept jpg, jpeg, png, gif and webp up to 10 MB), whether the ticket expires (and after how long), and whether a rejected upload returns a clear code.
60. **Library search at scale.** Is `exercises` filtered on the server for `search`, `body_part`, `type` and `tracking` for 2,500 or more rows? We also show the author; is `created_by` (name) returned? (Needed for "another author's exercise" in the FRD.)

### L. Weekly availability (trainer)

61. **`save_my_availability` details.** (a) Is the limit of 10 periods per day ours or yours? (b) May one clinic have two periods that touch (09:00 to 12:00 and 12:00 to 15:00)? We allow it. (c) After a clinic is removed from the trainer's links, what does `my_availability` return for periods already saved there? (d) Can a clinic admin enter availability for a trainer (the FRD has it on the clinic side); is that a different endpoint?
62. **Session dates (E2).** When will the endpoints be available? The menu item "Session dates" shows "This screen isn't available yet." and the session-request alert's "Add session date" opens it.

### M. Notifications (trainer, dietitian)

63. **Notification catalogue.** We have no list of events for the Dietitian or the Personal trainer (TRN-029, DIE-028, END-021, END-028): which events create a bell item, a patient push, or both; the text and the link; who is told (the dietitian only, the care team); and when a duplicate is stopped. We built none of this and send nothing. Please give the catalogue, or tell us it is not planned.
64. **Inactivity alerts.** The guide says Phase 3. Is there a date, and what is the rule (days without marking)?
65. **Push failure.** The FRD wants a warning on the trainer's screen if the patient's push could not be sent. The portal never sees this, since the ERP sends it. Will it be returned in the answer of the write (for example `push: "failed"`)?

### N. Lists and performance (HRD-004)

66. **Page size 2,500.** Does the ERP serve 2,500 rows in one answer, how large is it (we aim at 1 MB gzip), and how long does it take? Do `patients`, `consultations`, the masters and `diet_plans` filter, search and sort on the server, or must we do it on the full list? Our master lists read the whole list and search, sort and page in the browser.
67. **Total counts.** Do list answers carry the total (for "N of M" when a filter is on)?

### O. Sign-in, session and scope (real-account checks)

68. **Deactivation and lock.** When an account is deactivated while signed in, which code does the next call return, and how soon (immediately, or at the next refresh)? When five wrong passwords lock the account, is the lock per user or per user and address, and does a password reset clear it? We have only tested these with fake answers.
69. **Idle timeout.** Is the 30-minute idle end enforced by the ERP (refresh refused), or only by the portal? If only by us, the ERP keeps the session alive for a stolen token.
70. **Scope ended mid-session.** When a trainer's assignment (or a dietitian's care-team link) ends while a screen is open, we expect `OUT_OF_SCOPE` (we show "This patient is no longer assigned to you."). Please confirm it is that code, on both reads and writes, and not `FORBIDDEN`.
71. **Audit of refused calls.** Does the ERP write its own audit entry (user, role, action, record, time) for a refused call, or only the portal? The portal writes its own one for every refusal; we want to avoid a double record or a gap.

### P. Dietitian

72. **Profile card.** The Dietitian FRD's profile card shows "clinic open / clinic closed" and each assigned clinic with its city. Does `portal.me.get` return clinic opening hours (or an open flag) and `city` (see question 9)? Without them the card shows no clinic status.
73. **Diet templates.** Please confirm that the ERP's name check is case-insensitive and ignores spaces at the ends, that `delete_diet_template` never refuses (a template is never "in use"), and that the Macro targets Apply-template list reads the same records at once.

### Q. What the portal does not do, so the ERP team knows

These are not questions; they are gaps the ERP side must cover, or we should agree to drop them.

- Notifications to patients and to staff (see 63): nothing is sent from the portal.
- The final word on who is in scope (care team, clinic, trainer assignment): always the ERP's, on every call. The portal has no scope cache and no scope list of its own.
- Prescription PDF layout and numbering (see 6).
- Anything the FRD asks for that the endpoint does not return today (50, 51, 54, 72): the portal shows what the ERP gives and leaves the rest out.

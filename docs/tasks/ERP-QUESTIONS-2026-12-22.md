# Questions for the ERP team (2026-12-22)

Open items from the web team. Items marked "Answered in guide v5" were settled by the ERP guide of 2026-12-22 and are built or need nothing from the ERP team; do not send those. Section F was answered on 23 Dec 2026 except question 47 (the email placeholder domain, open with Dhruv). Answered questions from `ERP-ANSWERS-2026-12-17.md` are not repeated. Sections A to E come from the Endocrinologist FRD check and the earlier task notes; section F comes from the sign-in, 2-step verification, forgot-password and invite checks.

## A. Endocrinologist portal (from the FRD check)

1. **Answered in guide v5 — `uses` and `trial` added (W2); built.** ~~**Consultations, "Monthly visit 2 of 3" line.** You said `series_label` is null and we should show `uses`. The consultation rows don't document `uses`. Please confirm the field name, its shape and when it is sent.~~
2. **Menu and page gating by capability.** Please give the exact capability code for each Endocrinologist page: My Patients, Prescribe, Wellbeing flags, Referrals, Consultations, and the Medications, Dosage forms, Prescription dosage, Prescription duration and Lab tests masters. Our codes are guesses from the guide's defaults, and a wrong code would hide pages from real users.
3. **Answered in guide v5 — `flag.entries` (`{reason, days}`) added (W4); built.** ~~**Patient list, flag "· N days".** Each flag row sends only `reasons` and `since`. Can you add `days_open`, or should we work it out from `since` in clinic time?~~
4. **Answered in guide v5 — `sort` added (W12); built.** ~~**Patient list, "Last updated" sort.** `patient.patients` has no sort parameter. Can you add `sort` (last updated, name, next visit)?~~
5. **Answered in guide v5 — `current` and `next` added (W7); built.** ~~**Prescribe, "Current:" line.** The card sends only dose text and steps as strings, so we can't pre-fill the weekly day or show the frequency. Can you send structured `frequency`, `weekly_day` and `until` on the ongoing course?~~
6. **Prescription PDF.** Who generates it (ERP print format or portal)? Please confirm the layout, the RX number reset rule (per year or per clinic) and the gap policy.
7. **Push messages for prescription events (END-021) and the Endocrinologist notification feed (END-028).** Which events are emitted, with what titles and links? Can you write the audit entry for an issued prescription?

## B. Items already proposed by the ERP team (please give dates or status)

8. **Answered in guide v5 — both endpoints added (W1); built.** ~~`portal.scheduling.practitioners` and `appointment_types` in `package_tiles`. These block booking wizard steps 2 to 4 (ADM-059 to 063, 069).~~
9. `clinic_name` on `session_requests`, and `city` on `portal.me.get` and `portal.patient.clinics`.
10. **Answered in guide v5 — a `link` filter (added / needed) was added instead of `mode` (W3); built.** ~~A `mode` filter on `appointments` (online links, Added tab).~~
11. `used_by_active_count` on body parts.
12. **Answered in guide v5 — `details.reason` added (W9); built.** ~~`details.reason` on `SLOT_TAKEN` (booked, blocked, closed, past). Will you add it?~~
13. **Answered in guide v5 — 33 endpoints typed in OpenAPI (W10); optional to tighten our parsers.** ~~Types for the 33 untyped endpoints, scheduling first.~~
14. **Answered in guide v5 — refusals are audited (W11); nothing to build.** ~~Audit rows for capability and clinic-scope refusals (the denied-write audit in SHR-012).~~
15. Bucket CORS for the portal's addresses on staging, plus a test patient. Tell us the dev and staging addresses and we will send them.
16. Session dates and trainer availability (case E2/E3).

## C. Contract questions still open

17. **`activity_adherence` card.** We assumed `{percent, days}`. Please confirm the exact shape.
18. **Issued prescriptions keep their original snapshot (OD-new-6).** Please confirm that editing a dosage or duration master never changes issued prescriptions.
19. **Dosage master.** Is a duplicate time inside one dosage rejected? What is the strength format and maximum length?
20. **Package assignment (END-012).** What is the allowed start-date range? What is the end-date rule when the duration is in months? Does assigning replace the current package or add to it?
21. **Stop lines (OD-new-14).** May Dosage and Duration be left out when the change is Stop? Does "Other" need free text? Can a stop take effect on the same day the current step began (OD-new-19)?
22. **Scheduled steps (OD-new-17).** What happens when a future step already exists and a new step overlaps it?
23. **Flag mood values (OD-new-21).** Is it Good/Bad or Okay/Very bad?
24. **Answered in guide v5 — `search` and `active_only` added (W14); built.** ~~**Referral list (OD-new-25).** Which patients get a card? Do you want a name search and an active-only filter (you offered both)?~~
25. **Clinic timezone (OD-6).** Please confirm the clinic timezone for "today" and relative times. We use Asia/Kolkata for now.
26. **Records, "open the stored file" (OD-new-SHR-4).** May a patient-uploaded image or PDF be opened in the viewer, using `files.get_url`?
27. **Free booking slots (B36).** When is the free-slots list planned? Until then, staff type the time.

## D. Product decisions for Dhruv

28. Should the Gym Trainer get `comment.view` for their own patients?
29. Should clinic admins also get the `session_request.new` alert when the patient already has a trainer?
30. **Answered in guide v5 — `research_consent` is filled in (W15); built.** ~~Research consent: is any recording planned? Until then the card says "Not recorded yet".~~
31. **Answered in guide v5 — `portal.medication_settings.medication_settings` added (W13); built.** ~~Medication settings: will a read endpoint be added?~~
32. Lab values: is the assessment form the final place to record them?
33. Comments on a patient: may the author delete their own comment?
34. Does the "Current" badge (Dietitian FRD) sit alongside the Ongoing/Finished/Stopped tags (Endocrinologist FRD) (OD-new-SHR-10)?

## E. Differences kept on purpose (no answer needed)

- The FRD says OTP by SMS; the platform decision is WhatsApp (see question 40).
- The FRD says "Gym coach" and "Nutritionist"; we show "Personal trainer" and "Dietitian".
- The FRD's "Psychologist referral unlocks calendars" line should be dropped (decision 0098).

## F. Sign-in, 2-step verification, forgot password and invite

**Forgot / reset password**

35. **Answered 23 Dec — `auth.reset_inspect` added (MR 221); built (the reset page checks the link on open).** ~~**Reset link check on open.** Can you add an endpoint such as `auth.reset_inspect(token)` that says whether a reset link is still valid, like `invite_inspect` does for invites? With it, the portal can show "expired" as soon as the link is opened, instead of after the person types a new password.~~
36. **Answered 23 Dec — confirmed: 30 minutes, once, a newer link replaces the older.** ~~**Reset link rules.** Please confirm the reset link expires after 30 minutes, works once only, and is replaced when a new link is requested (the older link stops working).~~
37. **Answered 23 Dec — yes for the password lock; the code lock is not cleared (sign-in now says how long to wait).** ~~**Lock on reset.** Does a successful `auth.reset_password` clear the account lock (5 failed attempts / 15 minutes) straight away?~~
38. **Answered 23 Dec — yes, every session and refresh token ends.** ~~**Sessions after reset.** Does a password reset sign out sessions and refresh tokens that were already open?~~
39. **Answered 23 Dec — same success for every address; 10/h per email and IP, 60/h per IP (RATE_LIMITED); already handled.** ~~**Forgot-password response.** Please confirm `auth.forgot_password` returns success for unknown emails, deactivated accounts and wrong-role accounts, so the portal can show one message for every address. Is there a rate limit on this call, and which error code does it use?~~

**2-step verification**

40. **Answered 23 Dec — WhatsApp; the FRD's SMS is out of date. Our text already says WhatsApp.** ~~**Delivery channel.** Is the code sent by WhatsApp or by SMS? The FRD says SMS, and the portal says WhatsApp. Which should we show?~~
41. **Answered 23 Dec — no separate code; expired reads as OTP_INVALID. Matches the FRD.** ~~**Expired code.** Does `auth.staff_verify_otp` return a separate code for an expired code (distinct from a wrong one)? Today both show "That code is incorrect or has expired.", which matches the FRD.~~
42. **Answered 23 Dec — 10 minutes, `resend_in` 30 s, a resend replaces the earlier code; already handled.** ~~**Expiry and resend.** Please confirm the code lasts 10 minutes and `resend_in` is 30 seconds. Does a resend invalidate the earlier code?~~
43. **Answered 23 Dec — 5 wrong in 15 minutes lock for 15 minutes (`retry_in`); already handled.** ~~**Wrong-code limit.** How many wrong codes lead to a lock, and for how long? The portal shows "Please wait N minutes and sign in again" using `retry_in`.~~

**Sign-in**

44. **Answered 23 Dec — the role check already runs before the code (NO_PORTAL_ACCESS / ACCOUNT_DEACTIVATED); our message now reads "This account doesn't have portal access."** ~~**Role check timing.** The role check runs after the 2-step code. Can `auth.staff_login` return the person's roles, or a `NO_PORTAL_ACCESS` refusal, before the code step? The FRD expects the "no Endocrinologist access" message from the sign-in button.~~
45. **Answered 23 Dec — everything is logged, role refusals too; nothing to build.** ~~**Audit trail.** The FRD says every failed attempt and lock is written to the audit trail. Please confirm failed sign-ins, lock-outs, failed codes and role refusals are all logged. The 17 Dec answers said capability refusals are not logged yet.~~
46. **Answered 23 Dec — 4, 3, 2, 1, then ACCOUNT_LOCKED; already handled.** ~~**Attempts count.** Does `INVALID_CREDENTIALS` always send `attempts_left`, including when it reaches 1 and 0? (The portal now shows "1 attempt left.")~~
47. **Email domain.** Which email domain should the sign-in placeholder use now that the brand is MOH Clinics? It is `name@example.com` for now.

**Invite**

48. **Answered 23 Dec — sent by the ERP from Desk, `<portal>/activate?token=`, 7 days, once; already as built. The email text still says FIXOBESE until the brand moves.** ~~**Invite email.** The invite email and its link come from the ERP. Please confirm who sends it, the link address (`/activate?token=`), and how long the invite lasts.~~

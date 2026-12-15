# Admin portal: open questions (from reading the six Admin FRDs, 2026-12-14)

Numbers in brackets are the ADM tasks that hold the detail (each task also carries its own "Open question" text). Owner: **BA** needs a business answer, **ERP** needs the ERP team, **Design** needs Figma.

## A. Needs the ERP team first (blocks or changes several tasks)

1. **Counsellor has no capability (decision 2026-12-15: give it the same as Clinic Admin; ERP to configure).** No code in the appendix lists `FX Counsellor` as a default holder (not even `callback.work` or `appointment.book`), so a Counsellor-only user would get `NO_PORTAL_ACCESS`, yet the FRD and the sidebar give call-backs to the Counsellor. Which capabilities does Counsellor hold? [ADM-005, 007, 066]
2. **Admin views that the capability catalogue gives to Business Admin only:** Medicine slots, Medication settings, Meal slots (`masters.medicine_slots`, `settings.medication`, `settings.nutrition`), Activity settings (`settings.activity`), Terms and grievance topics, Staff and clinics (`masters.staff_clinics`), Document types (`masters.document_types`). The FRDs say Admin / Support can view some of them. Will a view capability be added? [ADM-106, 109, 137, 096, 044, 045, 125]
3. **`package.assign` is Endocrinologist-only**, but the FRD lets Admin assign packages and change the end date. [ADM-078, 031]
4. **No menu mapping:** no capability for "Reminders & content" or "Clinic details"; which codes gate each sidebar item? [ADM-005]
5. **Missing endpoints without an ERP task id:** patient requests, clinic details, messages to patients, resources and videos, terms and grievance topics, staff list/invite/deactivate, clinic care-team linking, practitioner master, booking rules, activity settings, medicine slots, medication settings, session requests (B29), a trainer list, onboarding status on consult rows. Please give task ids. [ADM-035 to 047, 028, 072 to 075, 088 to 090, 096, 106 to 110]
6. **Lists the booking dialog needs:** practitioners of a clinic and service, next free date, appointment types, free slots (B36). Confirm the B36 contract (`days[].has_free`, `slots[].reason`) or that we derive from day-view columns. [ADM-059, 061, 069]
7. **`SLOT_TAKEN` reasons:** add `details.reason` (`taken`, `closed`, `past`, `mode`, `practitioner`)? Dhruv is deciding. [ADM-050, 060]
8. **Document uploads:** `files.init_upload` has no field for note, document date or display name, and accepts only Prescriptions/Reports (no thumbnail category). Rename, move, delete and remove-with-reason are ERP C29. [ADM-114, 116 to 119, 041]
9. **Document types:** there is no way for a Clinic Admin to list active types for the upload dialog; rename is forbidden; no delete (deactivate only). [ADM-114, 125, 126]
10. **Assessment encoding:** how multiple-choice, unit objects and the section 5 grid are encoded in `answers`; `badges` cover sections 1 to 6 only; `labs_measured_on` is not in the FRD. [ADM-020 to 026]
11. **Notification feed:** "Invited patient signed in", "Onboarding stalled" and "First appointment requested" have no title; ask for a patient-id link on "New patient signed up" and "Assessment submitted". [ADM-048, 071, 104, 120]
12. **Privacy v1.0** cannot be published from the portal on a new site (published in Desk). [ADM-043]
13. **`patient.clinics` has no address**, but the FRD makes it mandatory for live clinics. [ADM-045]
14. **Call-back log returns a staff e-mail** while the visit history never does: we show "Staff". Confirm. [ADM-068]

## B. Needs BA / product decisions

15. **Today dashboard** is not described in either Admin FRD (only Figma): header wording and city for multi-clinic staff, meaning of "Counsellor consults open", "Red flags open", "Due within 24 h", "New requests", "Later this week". [ADM-001 to 004]
16. **Can Admin / Support or the Super-admin prescribe?** The FRD says yes; the ERP gives `prescription.issue` to the Endocrinologist only and refuses non-doctors. [ADM-100, 101]
17. **Counsellor experience:** separate menu from Clinic Admin or the same? [ADM-007]
18. **Add patient:** names 50 (Super-admin FRD) or 40 (Home FRD); UID mandatory (FRD) or optional (ERP); allowed `activity_level` values; neutral message for a duplicate mobile of another clinic; WhatsApp consent control ("Patient agreed to WhatsApp messages") because the ERP refuses the app link when consent is "not asked". [ADM-011 to 014, 016]
19. **Marking a patient inactive:** what changes (appointments, app account, reminders), reason required? [ADM-010]
20. **Appointments:** do staff screens say Dietitian / Personal trainer for the services; show the Psychologist filter; "Home visit" mode; how the paired dietitian row is recognised; can an outcome be corrected and for how long (proposed 7 days); the "Past" tab versus "Awaiting Outcome"; booking before packages exist; booking a patient of another clinic by full mobile. [ADM-051 to 065]
21. **Dietitian half of a paired visit:** the FRD lets the clinic move it alone; the ERP cannot (B37). Cancel and rebook only for now. [ADM-062, 064]
22. **Counselling:** duration is editable in the FRD but `book_counselling` has none (read-only); which screen creates a patient for a call-back with none; is "Dr. Saumil Shah" a fixed counsellor. [ADM-067 to 070]
23. **Activity:** "Ending soon" is "7 days or fewer" or the setting (1 to 14); a plan ending today Active or Ending soon; Admin publishing over a running trainer plan; "End the current plan today" shown disabled until the ERP builds it; OD-8 defaults (plan length 4, ending soon 7, back-dated 2, inactivity 5, undo window) need sign-off. [ADM-081 to 096]
24. **Medicine and meal slots:** is Meal a closed list; defaults conflict inside the FRD (Breakfast 8:00 / 18% versus 8:30 / 20%); can a slot be hidden and still count to 100%; Ending soon message text; "Show finished medicines for" affects only the app? [ADM-107 to 110, 136 to 138]
25. **Records:** does the format filter replace or intersect the All/Documents/Images tab; is the patient told on rename; may a system prescription PDF be deleted; maximum length of the "Other" removal reason; where staff see "Deleted by patient". [ADM-112 to 121]
26. **Food log:** Cal versus kcal; how "planned meals" and "logged from the plan" are counted; custom-food flag owner and the 2,000 per portion limit; rounding of item calories; optional "no food for 3 days" alert. [ADM-128 to 139]
27. **Diet gaps monthly** has no requirement text in any FRD: what is a gap, who uses it, columns, filters, capability. [ADM-140]
28. **Patient requests:** Reject on erasure/deletion, who generates the Access-my-data copy, what the record looks like after erasure. [ADM-035 to 037]
29. **Staff and clinics, staff invite/deactivate:** not specified in the FRDs; in scope? Can Clinic Admin invite; can the last Business Admin be deactivated; what happens when the last endocrinologist of a live clinic is unlinked. [ADM-045 to 047]
30. **Audit viewer and retention:** is a screen wanted? [ADM-049]
31. **Where these sit in the sidebar** (Figma has no entry): Exercises master, Document types, Diet templates, Booking rules, Packages master, Practitioner master, session-request queue. Design to add. [ADM-056 and others]
32. **Wording:** "Gym coaches" in Figma reads "Personal trainers"; SMS in the FRD versus WhatsApp everywhere else; onboarding assessment title and domain names (Super-admin FRD long names versus SHR-004 short names).

## C. Contradictions where the ERP guide was followed

Under-18 refused (FRD has no rule); callback statuses (FRD New/Scheduled, ERP New, Called, Call later, Not reachable, Session booked, Closed); `patient.assign_care_team` still in the appendix though the FRD removes per-patient assignment; weight, height and waist ranges differ between assessment and readings (followed the ERP `assessment.questions` low/high); the FRD treats the Profile tab, health data, packages, wellbeing and flags as existing but the ERP has not built them.

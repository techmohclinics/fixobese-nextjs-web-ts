# TRN-028 — Weekly availability and Session dates links

| Field | Value |
| ----- | ----- |
| Epic | T7 |
| Portal | Personal trainer |
| Type | Feature (navigation) |
| Priority | P2 |
| Initial status | IN PROGRESS |
| Blocked by | OD-10 |
| Depends on | TRN-001, TRN-005 |
| FRD reference | Gym_Trainer.txt 2.1, 8 |

**Description** — The sidebar items "Weekly availability" and "Session dates" open the existing E1 and E2 screens unchanged. This task only provides navigation, the "Add session date" shortcut target, role access and a placeholder until the specifications exist. Nothing in E1/E2 is redefined here.

**Scope** — In: routes, guards, embedding or linking, return navigation, shortcut from alert. Out: slot entry, session date upload, booking logic (E1/E2/E3 specs, OD-10).

**Acceptance criteria**
- AC-1 Sidebar items open `/availability` and `/session-dates`, guarded for the trainer role.
- AC-2 The trainer can act on their own availability and session dates only (or the clinic on their behalf, per E1/E2 spec); another trainer's data is not reachable.
- AC-3 The "Add session date" shortcut (TRN-005) opens Session dates; after saving, return is possible with browser back.
- AC-4 Until OD-10 provides the screens, each route shows "This screen isn't available yet." and no fake data; it is not hidden from the menu.
- AC-5 Phone/tablet: reachable via the drawer.

**Checklist**
- [ ] Dev
- [ ] Labels
- [ ] Authorization
- [ ] Audit: per E1/E2 spec
- [ ] Notifications: per E1/E2/E3 spec
- [ ] API adapter: pending OD-10
- [ ] Accessibility
- [ ] Responsive
- [ ] Tests written
- [ ] Docs

**UI labels**

| Key | English value | Where used |
| --- | ------------- | ---------- |
| TRAINER_AVAILABILITY_TITLE | Weekly availability | heading |
| TRAINER_SESSION_DATES_TITLE | Session dates | heading |
| TRAINER_SCREEN_PENDING | This screen isn't available yet. | placeholder |
| existing: TRAINER_NAV_* (TRN-001) | | |

**Test cases**

| TC ID | Type | Priority | Preconditions | Steps | Expected result | Covers |
| ----- | ---- | -------- | ------------- | ----- | --------------- | ------ |
| TC-TRN-028-01 | E2E | P1 | Trainer | Click both menu items | Routes open | AC-1 |
| TC-TRN-028-02 | Authz | P0 | Other trainer's id | Request their availability | 404 | AC-2 |
| TC-TRN-028-03 | E2E | P1 | Session request alert | Click Add session date, back | Session dates opens; back returns to Today | AC-3 |
| TC-TRN-028-04 | Component | P2 | OD-10 pending | Open | "This screen isn't available yet." | AC-4 |
| TC-TRN-028-05 | E2E | P2 | 375 / 768 | Use drawer | Reachable | AC-5 |
| TC-TRN-028-LBL | Unit | P1 | none | Label check | Keys exist | all |

## Progress (2026-12-24)
- Built: `/weekly-availability` is the trainer's own week from the ERP (case E1, which the ERP guide v5 now documents): Monday to Sunday with Previous, Next and This week, times per clinic (from, to) for the clinics the trainer is linked to, days before today read only, up to 10 times a day, the end after the start and no overlaps (touching is fine), Save availability with the ERP's version and an Idempotency-Key, a week changed elsewhere keeps the typed times and offers Reload, leaving with unsaved changes asks first. `/session-dates` stays in the menu and says 'This screen isn't available yet.' (the ERP has not built case E2). A session-request alert on Today now offers Add session date, which opens Session dates. Deviations: the card only asked for links and a placeholder, the real E1 screen is extra because the ERP now supports it; the URL is `/weekly-availability`, not `/availability`; a clinic entering availability for a trainer is not built here. Checked with unit, route and component tests only; not checked in a browser or against the real ERP.

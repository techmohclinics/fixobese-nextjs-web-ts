# Epic: S2 Book, change and cancel

Module: Admin / Support Portal

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [ADM-057](ADM-057-book-appointment-dialog-shell-and-step-1-patient-and.md) | Book appointment dialog: shell and Step 1 patient and clinic | P0 | READY FOR REVIEW | none | ADM-050, SHR-001 (patient search), FND-017, FND-006 | 8 | 9 |
| [ADM-058](ADM-058-book-appointment-step-2-what-would-you-like-to-book.md) | Book appointment Step 2: what would you like to book | P1 | READY FOR REVIEW | ERP B15 to B18 (packages and visits left); trial flag in scheduling rows | ADM-057, ADM-079 | 8 | 9 |
| [ADM-059](ADM-059-book-appointment-step-3-choose-the-doctor.md) | Book appointment Step 3: choose the doctor | P1 | WAITING EXTERNAL | ERP: no practitioner list endpoint for a clinic and service, no 'next free' (B36 | ADM-058, ADM-074 | 8 | 9 |
| [ADM-060](ADM-060-book-appointment-step-4-mode-date-and-time-typed-time.md) | Book appointment Step 4: mode, date and time (typed time) | P0 | READY FOR REVIEW | none (free-slot strip is ADM-061, WAITING EXTERNAL B36) | ADM-057, ADM-050 | 8 | 9 |
| [ADM-061](ADM-061-book-appointment-step-4-date-strip-and-free-slots.md) | Book appointment Step 4: date strip and free slots | P2 | READY FOR REVIEW | ERP B36 (free slots per practitioner and day) | ADM-060, ADM-073 | 8 | 8 |
| [ADM-062](ADM-062-dietitian-right-after-the-doctor-paired-booking.md) | Dietitian right after the doctor (paired booking) | P1 | READY FOR REVIEW | none (trial selection by the doctor needs B15-B18, see Open question 17) | ADM-060, ADM-050 | 8 | 9 |
| [ADM-063](ADM-063-booking-summary-confirm-booking-and-booked-screen.md) | Booking summary, confirm booking and booked screen | P0 | READY FOR REVIEW | none | ADM-060, ADM-062, ADM-050 | 9 | 10 |
| [ADM-064](ADM-064-change-date-or-time-of-an-appointment.md) | Change date or time of an appointment | P0 | READY FOR REVIEW | none (slot list needs B36, typed time until then) | ADM-055, ADM-060, ADM-050 | 9 | 10 |
| [ADM-065](ADM-065-cancel-appointment-and-book-another-time.md) | Cancel appointment and Book another time | P0 | READY FOR REVIEW | none | ADM-055, ADM-060, ADM-050 | 8 | 9 |
<!-- TASK_TABLE:END -->

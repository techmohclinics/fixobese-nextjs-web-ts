# Clinical sign-off sheet: prescribe screen messages (END-013, END-017)

Prepared 2026-12-23. **For the clinical reviewer (an Endocrinologist or the clinical lead).** Engineering cannot give this sign-off.
For each proposed message, tick **Approve** or write the replacement text. Changing any of them is a one-line catalogue edit, no rebuild of logic.

Where `{medicine}` appears, the portal inserts the medicine name from the master list (for example "Metformin"). `{count}` is a number.

## A. Messages we propose (the FRD gives the rule but not the words)

| # | Shown when | Proposed message | Approve | Replacement wording |
| - | ---------- | ---------------- | ------- | ------------------- |
| 1 | The same medicine is on two rows of one prescription | {medicine} appears on more than one row. | [ ] | |
| 2 | Stop is chosen but the patient has no ongoing course of that medicine | Stop needs an ongoing course of {medicine}. | [ ] | |
| 3 | Stop is chosen without a reason | Choose a reason for stopping {medicine}. | [ ] | |
| 4 | The medicine was deactivated after it was picked | Medication {medicine} is inactive and can't be prescribed. | [ ] | |
| 5 | A row on an ongoing medicine has no change type chosen | Choose a change type for {medicine}. | [ ] | |
| 6 | Another prescription changed the patient's medicines while this one was being written (the portal refreshes the Current lines and keeps what was typed) | This patient's medicines changed while you were prescribing. Check the Current lines and issue again. | [ ] | |
| 7 | Several rows are wrong at once (read out to screen-reader users) | {count} problems to fix | [ ] | |
| 8 | Weekly day or When to take is empty | Choose a value. | [ ] | |
| 9 | A non-doctor tries to issue | Only a doctor can issue a prescription. | [ ] | |
| 10 | Issue is pressed twice or while an earlier issue is still running | This prescription is already being issued. Check the patient's Prescriptions before trying again. | [ ] | |

## B. Messages quoted from the FRD (listed so you can confirm they are still right)

| # | Shown when | Message (FRD) | Still correct |
| - | ---------- | ------------- | ------------- |
| 11 | A row is missing medication, dosage or duration | Each row needs a medication, dosage and duration | [ ] |
| 12 | Start chosen for a medicine that is already ongoing | {medicine} is already ongoing — use Maintain, Step-up or Step-down | [ ] |
| 13 | Maintain, Step-up or Step-down chosen with no ongoing course | {medicine} has no ongoing course — use Start | [ ] |

## C. Two clinical rules to confirm at the same time

Both come from the open decisions list; they change behaviour, not just words.
- **End-date convention (OD-new-15):** how the end date is counted from the start date and the number of days.
- **Strength and unit comparison (END-015):** how Step-up and Step-down are decided when strengths or units differ.

Reviewer: ____________________  Role: ____________________  Date: ____________

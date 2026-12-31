# ERP API guide v7: what it means for the web portal (2026-12-31)

Source: `ERP API Docs/web-portal-api-guide-v7.md`. The only change since v6 is "Dietitian" step 2 (decision 0137; the ERP merges it once the portal uses the new names). Checked against the code on 2026-12-31; not against the live ERP.

| Step 2 change | What the portal does |
|---|---|
| Service key `nutritionist` becomes `dietitian` in answers | Already read as `dietitian` (step 1 work); either key works. |
| Pair tile `endocrinologist_nutritionist` becomes `endocrinologist_dietitian` | Our own name for it is now `endocrinologist_dietitian`; the old one is still turned into it when an answer is read (`src/lib/service-key.ts`). |
| Error `NO_NUTRITIONIST` becomes `NO_DIETITIAN` | Both are accepted (409, same message, our own words). The code is compared as the lower-case `no_dietitian`; the tile's reason `no_dietitian` is never read (we use the tile's `reason` text). |
| Capability `package.nutritionist_trial` becomes `package.dietitian_trial` | The portal never reads this code: the trial switch is shown by `actions.can_set_trial` from the package card. Nothing to change. |
| `nutritionist_after`, `set_nutritionist_trial`, `nutritionist_type`, `with_nutritionist`, `nutritionist_trial(_selected)`, preview `nutritionist`, the service `nutritionist` in requests | Removed on the ERP. The portal already sends and prefers the new names (step 1); it still falls back to the old answer fields, harmless. |

Result: the portal uses only the new names in everything it sends, and reads both in what it receives, so it works before and after the ERP merges step 2. Tests TC-ADM-058-13, TC-ADM-050-06.

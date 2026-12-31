/**
 * Adapter convention (FND-001).
 *
 * Each backend capability gets one folder and nothing outside it imports ERPNext
 * transport shapes:
 *
 *   src/lib/adapters/<capability>/
 *     dto.ts     - ERPNext transport types (snake_case, as the API returns them)
 *     schema.ts  - zod schemas for those DTOs (the trust boundary)
 *     mapper.ts  - transport -> domain mapping (camelCase, UI-ready, no raw text)
 *     index.ts   - server-only functions: call `erpNextRequest(path, { schema })`,
 *                  map, and throw `AppError`. Never return or log raw backend text.
 *
 * UI models live with the feature, not here. Pass `actor` (from `withUserSession`)
 * on every call that acts on behalf of a staff member.
 */
export {};

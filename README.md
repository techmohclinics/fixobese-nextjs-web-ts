# Fixobese Next.js web app

Next.js App Router and TypeScript starter with a server-side ERPNext REST integration.

## Requirements

- Node.js 22.22.1 or later
- npm
- An ERPNext site and API key/secret for API calls

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `ERPNEXT_BASE_URL`, `ERPNEXT_API_KEY`, and `ERPNEXT_API_SECRET` in `.env.local`. Never prefix ERPNext credentials with `NEXT_PUBLIC_`; that would expose them to browser code. The server-side client is in `src/lib/erpnext/client.ts`.

ERPNext requests must run in server code. For example, a server component or an authenticated route handler can call:

```text
getERPNextResource<Customer>("Customer", 'fields=["name","customer_name"]')
```

## API request handling

Use `apiRequest<T>()` from `src/lib/api/client.ts` in client components to call same-origin Next.js API routes. It serializes JSON bodies and query parameters, normalizes success responses, and throws `ApiClientError` with the HTTP status, error code, and details for failures. It rejects absolute and protocol-relative URLs so browser code cannot call ERPNext directly.

Use `erpNextRequest<T>()` from `src/lib/api/server.ts` in server components and route handlers for ERPNext calls. It uses the server-only ERPNext credentials and returns `{ success, data, message? }`; request errors throw `ERPNextError` with the HTTP status. The existing `getERPNextResource()` and `callERPNextMethod()` helpers use the same implementation.

Next.js route handlers should return `apiSuccess(data, message?)` or `apiFailure(code, status, { details? })` from `src/lib/api/response.ts`. In client components, `useApiRequest()` exposes `execute`, `isLoading`, `error`, and `successMessage`; pass `isLoading` to `Button` to disable it and show its spinner. Map error codes to UI-label keys instead of displaying raw backend messages.

The root page contains the staff sign-in screen. Its form posts to the same-origin `/api/auth/sign-in` route. That server route calls the whitelisted ERPNext method configured by `ERPNEXT_AUTH_SIGN_IN_METHOD` (default: `fixobese.api.auth.sign_in`). It never sends the ERPNext API secret to the browser.

The ERPNext method must accept `email`, `password`, and `keepSignedIn`. Normalize email comparisons case-insensitively. It must verify the account is active and has exactly the Endocrinologist role, enforce a 5-failure lockout for 15 minutes, enforce a 30-minute idle timeout regardless of `keepSignedIn`, and write every failed attempt and lock to the audit trail. Do not log passwords. Return one of these JSON values in ERPNext's normal `message` response:

```json
{ "status": "verification_required", "challengeId": "one-time-challenge-id" }
{ "status": "invalid_credentials", "attemptsLeft": 4 }
{ "status": "locked" }
{ "status": "deactivated" }
{ "status": "role_forbidden" }
```

The Next.js route stores the one-time challenge ID in an HTTP-only, same-site cookie. The 2-step verification, forgot-password, invite-activation, and authenticated session flows still need their requirements and matching ERPNext methods before they can be completed. Never call ERPNext with the API secret from a client component.

## UI labels

All text shown to users belongs in the UI label resources, including page copy, field labels and placeholders, button text, validation messages, accessibility text, metadata, and manifest text. Do not put user-facing copy directly in a component or page.

- Add label keys to `src/constants/uiLabels.ts` and their values to `public/ui-labels-en.json`.
- Server components use `getUiLabels()` and `getUiLabelValue()` from `src/lib/services/ui-labels.ts` and `src/lib/ui-label-messages.ts`.
- Client components use `useUiLabels()`.
- Use `LabelButton` and `TextField` for button and field text; both accept typed UI label keys. Pass only translated validation text through `errorMessage`, or use `errorKey`.
- Build Zod schemas with a `LabelTranslator`, as in `src/lib/validation.ts`, so validation errors are localized.
- Use `generateUiLabelMetadata()` for route-specific page metadata. The root metadata and manifest already use labels.
- Optional hosted label JSON URLs can be set in `.env.local`; local label files remain the fallback and fill any missing remote keys.

The label JSON follows the reference project's `{ type, value }` shape. Keep labels as strings and use `{name}` placeholders for interpolation.

## Dashboard theme and UI components

The shared theme is defined in `src/app/globals.css` as CSS variables and exposed to Tailwind v4 through `@theme inline`. FIXOBESE uses a warm clinical palette: warm off-white work areas, white cards, deep ink navigation, jade actions, and a restrained coral highlight. Success, warning, and destructive states have separate semantic colors. Change the tokens there to update the application consistently. `components.json` is configured for the New York component style, CSS variables, and Lucide icons.

The same theme file defines the sans, heading, and monospace font stacks plus display, page-title, and section-title sizes. The system font fallbacks keep the interface crisp without requiring remote font downloads. Visit `/components` to inspect the typography and interactive examples of the shared UI components.

Reusable primitives live in `src/components/ui` and are exported from `src/components/ui/index.ts`: button, input, textarea, select, checkbox, switch, date and range pickers, field helpers, card, badge, chip, removable tag, alert, dialog, tabs, breadcrumb, timeline, progress, loader, skeleton, empty state, avatar, separator, accessible table parts, and bar, line, and donut charts. Text is supplied through component props so screens can continue to use the UI label catalog. Existing `TextField` and `LabelButton` are themed wrappers that resolve catalog keys.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm start` — run the production server
- `npm run lint` — lint the project
- `npm run typecheck` — check TypeScript types
- `npm run format` — format project files
- `npm run lint-staged` — run formatting and linting on staged files

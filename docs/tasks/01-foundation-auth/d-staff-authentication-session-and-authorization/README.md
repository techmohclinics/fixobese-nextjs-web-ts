# Epic: D — Staff authentication, session and authorization

Module: Foundation & Auth

<!-- TASK_TABLE:START -->
## Tasks

| ID | Task | Pri | Status | Blocked by | Depends on | AC | TC |
| -- | ---- | --- | ------ | ---------- | ---------- | -- | -- |
| [FND-007](FND-007-staff-sign-in-screen-role-parameterised.md) | Staff sign-in screen (role-parameterised) | P0 | READY FOR REVIEW | none for UI; OD-new-A (portal entry URLs) | FND-001, FND-003, FND-004 | 14 | 18 |
| [FND-008](FND-008-two-step-verification-via-whatsapp-otp.md) | Two-step verification via WhatsApp OTP | P0 | READY FOR REVIEW | OD-2 (WhatsApp provider, template, fallback, failure copy), OD-7 (OTP ownership) | FND-007, FND-018 | 13 | 16 |
| [FND-009](FND-009-forgot-password-and-reset-password.md) | Forgot password and reset password | P0 | READY FOR REVIEW | FND-018 (reset request/consume endpoints, OD-1, OD-7) | FND-007, FND-018 | 9 | 11 |
| [FND-010](FND-010-invite-activation.md) | Invite activation | P0 | READY FOR REVIEW | FND-018 (invite lookup/activate endpoints, OD-1, OD-7) | FND-009, FND-018 | 8 | 9 |
| [FND-011](FND-011-session-lifecycle-idle-timeout-keep-signed-in-lo.md) | Session lifecycle (idle timeout, keep-signed-in, logout, revocation) | P0 | READY FOR REVIEW | OD-7 (session model: ERPNext session vs own signed cookie), OD-6 (idle-activity  | FND-007, FND-001, FND-002 | 12 | 14 |
| [FND-012](FND-012-route-guards-rbac-and-server-side-scope-enforcem.md) | Route guards, RBAC and server-side scope enforcement | P0 | READY FOR REVIEW | OD-1 (scope source of truth: ERPNext permission queries), OD-new-A (portal URLs) | FND-011, FND-001 | 13 | 16 |
<!-- TASK_TABLE:END -->

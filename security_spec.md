# PARKWISE Security Specification (Phase 0)

## 1. Data Invariants
1. **No Self-Privilege Escalation**: A user creating `users_public/{userId}` can only choose `driver`, `resident`, or `merchant` (unless their verified email matches the bootstrap super admin). Users cannot modify their own `role` field on update, and cannot write to `/admins` or `/verifiers`.
2. **PII Isolation**: Email and phone reside strictly in `/users_private/{userId}`, readable only by the document owner or an administrator. Public parking zone pages never query user profiles, sessions, or private records.
3. **Authority Approval Gate**: Only administrators can create/approve/suspend/reject `/parking_zones` or change `approvalStatus`. Field verifiers can submit `/field_verifications` and update observation notes/timestamps only via admin review or dedicated verification logs; they cannot change `approvalStatus`.
4. **Session Ownership & Terminal Locking**: Drivers can create, read, and update only their own `/parking_sessions` (`userId == request.auth.uid`). Once `status == 'ENDED'`, a session cannot be reopened or modified.
5. **Immutable Audit Trail**: `/audit_logs` can only be created and read by verified administrators and cannot be updated or deleted.
6. **Strict Schema & Bounds**: Every string has explicit `.size()` limits, every ID matches `^[a-zA-Z0-9_\-]+$`, and every `create`/`update` enforces exact key allowlists and server timestamps (`request.time`).

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Admin Registration**: User sets `role: "admin"` when creating `/users_public/{uid}`.
2. **Self-Role Escalation Update**: User updates `/users_public/{uid}` changing `role` from `"driver"` to `"super_admin"`.
3. **Shadow Field Injection**: Attacker includes extra field `isAdminBypass: true` in `/parking_reports/{id}`.
4. **Fake Admin Marker Write**: Non-admin user attempts to create `/admins/{uid}`.
5. **Unverified Email Admin Spoof**: Token has `email` matching admin, but `email_verified: false`.
6. **PII Cross-Read**: Driver A attempts `get` on `/users_private/{driverB}`.
7. **Unapproved Zone Public Scrape**: Unauthenticated user queries `/parking_zones` without `approvalStatus == 'APPROVED'` filter.
8. **Verifier Approval Bypass**: Field verifier tries to update `approvalStatus: "APPROVED"` on `/parking_zones/{id}`.
9. **Merchant Self-Approval**: Merchant updates `approvalStatus: "APPROVED"` on `/merchants/{id}`.
10. **Session Hijack / Reopen**: Driver tries to update an `ENDED` session back to `ACTIVE` or update another driver's session.
11. **Client Timestamp Forgery**: Payload passes backdated timestamp instead of `request.time` for `createdAt`.
12. **Resource Poisoning (1MB ID / Oversized String)**: Attacker sends 200-char document ID or 10KB `notes` field.

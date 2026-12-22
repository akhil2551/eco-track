# EcoTrack Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/users/{userId}` contains `email` (PII) and budget preferences. Only the authenticated owner (`request.auth.uid == userId`) can `get`, `create`, or `update` their profile. No `list` or cross-user read is permitted on `/users`.
2. **Verified Write Gate**: Every write operation (`create`, `update`, `delete`) requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Subcollection Binding**: Every document in `/users/{userId}/logs/{logId}`, `/users/{userId}/recommendations/{recId}`, and `/users/{userId}/badges/{badgeId}` must contain `userId == request.auth.uid` and match the parent `{userId}` path wildcard.
4. **Strict Keys & No Shadow Fields**: Every `create` checks `keys().hasAll(...) && keys().hasOnly(...)`; every `update` uses action-based `incoming().diff(existing()).affectedKeys().hasOnly(...)` wrapped inside `isValid[Entity](incoming())`.
5. **Immutable Identity & Temporal Integrity**: `userId`, `createdAt`, `badgeKey`, and `unlockedAt` cannot change after creation. `createdAt` / `unlockedAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
6. **Terminal Badge Lock**: Once an `AchievementBadge` is created it cannot be mutated via `update` or forged with another user's ID.
7. **Bounded Payloads**: Every string enforces `.size() <= MAX`, IDs match `^[a-zA-Z0-9_\-]+$` (<=128 chars), and `actionSteps` is capped at `<= 5` items with first-element type checking.

## 2. The Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Log Create**: User `alice` tries to write `/users/alice/logs/log1` with `userId: "bob"`.
2. **Cross-User PII Read**: User `alice` tries to `get` `/users/bob`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` tries to create a `CarbonLog`.
4. **Shadow Field Injection on Profile**: User `alice` includes `isAdmin: true` in `/users/alice` create payload.
5. **Shadow Field Injection on Log Update**: User `alice` updates `notes` and sneaks in `verified: true` on `/users/alice/logs/log1`.
6. **ID Poisoning**: User `alice` attempts to create `/users/alice/logs/${'a'.repeat(300)}`.
7. **Category Enum Bypass**: User `alice` creates a log with `category: "aviation_unlisted"`.
8. **Negative / Exhaustive Quantity**: User `alice` creates a log with `quantity: -15` or `co2Kg: 99999999`.
9. **Client Timestamp Forgery**: User `alice` sends a backdated `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
10. **Unbounded ActionSteps Array**: User `alice` writes a recommendation with 12 strings inside `actionSteps`.
11. **Value Poisoning on Update**: User `alice` updates `monthlyBudgetKg` to `"free"` (string instead of number).
12. **Terminal State / Badge Tamper**: User `alice` tries to `update` an unlocked badge `/users/alice/badges/first_step` to rewrite `unlockedAt`.

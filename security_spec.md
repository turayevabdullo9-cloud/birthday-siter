# Security Specification & Threat Model — Sevinch Opa Birthday Wishes

## 1. Data Invariants
1. Every `/wishes/{wishId}` document must belong to an authenticated user whose `authorUid` equals `request.auth.uid` and whose email is verified (`email_verified == true`).
2. `category` must strictly be either `"Dugona"` or `"Qarindosh"`.
3. `senderName` is bounded between 1 and 80 characters; `message` is bounded between 1 and 1200 characters.
4. `createdAt` is immutable and must equal `request.time` at creation.
5. Only the verified owner (`isAdmin()`, matching `turayevabdullo9@gmail.com` or `/admins/{uid}`) may list or read all wishes; non-owner authenticated users may only read/update their own submitted documents.
6. Document IDs `{wishId}` and `{userId}` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.

## 2. The "Dirty Dozen" Attack Payloads (All Must Result in PERMISSION_DENIED)
1. **Unauthenticated List**: Anonymous/unauthenticated `list` on `/wishes`.
2. **Non-Owner List Scrape**: Signed-in non-admin user runs unrestricted `list` on `/wishes` without `where('authorUid', '==', uid)`.
3. **Unverified Email Spoof**: Signed-in token with `email: "turayevabdullo9@gmail.com"` and `email_verified: false`.
4. **Shadow Field Injection**: `create` on `/wishes/w1` with extra ghost field `isVerified: true`.
5. **Identity Spoofing**: `create` on `/wishes/w2` with `authorUid` set to another user's UID.
6. **Client Timestamp Forgery**: `create` on `/wishes/w3` with a backdated `createdAt` not matching `request.time`.
7. **Empty Wish Bypass**: `create` on `/wishes/w4` with `message: ""`.
8. **Denial-of-Wallet Oversized Message**: `create` on `/wishes/w5` with 5,000-character `message`.
9. **ID Poisoning**: `create` on `/wishes/` with 200-character or invalid-symbol ID (`bad$id`).
10. **Invalid Category Injection**: `create` on `/wishes/w6` with `category: "Admin"`.
11. **Immutable Field Tampering**: `update` on `/wishes/w1` attempting to mutate `createdAt` or `authorUid`.
12. **Privilege Escalation**: Non-admin user attempting `create` on `/admins/{uid}`.

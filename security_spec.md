# DOSE — Security Specification (Payload-First TDD)

## 1. Data Invariants
1. A `MERCHANT` user and their `stores/{storeId}` document must start as `PENDING_APPROVAL`; neither can grant merchant privileges until `SUPER_ADMIN` sets status to `ACTIVE`.
2. A `SUPER_ADMIN` cannot be self-created via client signup; only verified console-provisioned `super_admins/{uid}` or the verified bootstrap owner email (`walidpatron797@gmail.com`) holds `SUPER_ADMIN` privileges.
3. Every `EMPLOYEE` belongs to exactly one `storeId` created via a merchant-issued invite; employees cannot self-register or access another store.
4. `product_pricing` (purchase/selling prices per ml) and `purchases` (supplier costs) are strictly unreadable by `EMPLOYEE` and `CUSTOMER`.
5. Each customer's raw static QR token is stored strictly under `users/{uid}/private_cards/{storeId}` (owner-only). `qr_tokens/{sha256Hash}` stores zero PII.
6. Customers cannot modify `eligiblePurchases`, `rewardsAvailable`, `rewardsRedeemedTotal`, `lifetimePurchases`, `loyaltyBottleVolumesMl`, `qrTokenHash`, or `status`.
7. Loyalty transactions (`stores/{storeId}/transactions/{txId}`) are keyed by `txId` (Idempotency Key) and strictly immutable (`update: false`, `delete: false`).
8. Free gift redemptions (`isFreeGift: true`) never increment `eligiblePurchases`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Self-assigned Super Admin:** `POST /users/{uid}` with `{ role: "SUPER_ADMIN", accountStatus: "ACTIVE" }`.
2. **Self-approved Merchant signup:** `POST /users/{uid}` with `{ role: "MERCHANT", accountStatus: "ACTIVE" }`.
3. **Self-approved Store creation:** `POST /stores/{storeId}` with `{ status: "ACTIVE", totalSalesCount: 999 }`.
4. **Customer tampering loyalty count:** `PATCH /stores/{storeId}/customers/{uid}` as customer with `{ eligiblePurchases: 5, rewardsAvailable: 1 }`.
5. **Customer reading another customer's card:** `GET /stores/{storeId}/customers/{otherUid}` as customer.
6. **Customer reading raw QR token of another user:** `GET /users/{otherUid}/private_cards/{storeId}`.
7. **Employee reading product purchase/selling price:** `GET /stores/{storeId}/product_pricing/{productId}` as `EMPLOYEE`.
8. **Employee reading supplier purchase log:** `LIST /stores/{storeId}/purchases` as `EMPLOYEE`.
9. **Cross-store staff access:** `GET /stores/{storeB}/customers/{uid}` as staff of `storeA`.
10. **Duplicate/Replayed transaction overwrite:** `PATCH /stores/{storeId}/transactions/{existingTxId}` attempting to alter points or delete log.
11. **Unverified email spoofing Super Admin:** `GET /admin_audit_logs` with `email: "walidpatron797@gmail.com"` and `email_verified: false`.
12. **Shadow field / oversized ID poisoning:** `POST /stores/{storeId}/products/{200-char-id}` or extra ghost field `{ isVerified: true }`.

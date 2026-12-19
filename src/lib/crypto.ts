/**
 * Cryptographic helpers for static unique QR loyalty tokens (zero PII),
 * SHA-256 hashing, idempotency keys, and deterministic invite IDs.
 */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Generates an unguessable 256-bit random QR token prefixed with `DOSE1.`
 * Contains ZERO personally identifiable information (no email, phone, or name).
 */
export function generateStaticQrToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `DOSE1.${bytesToBase64Url(bytes)}`;
}

/**
 * Computes lowercase SHA-256 hex digest using the browser Web Crypto API.
 */
export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value.trim());
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Generates a short human-readable non-PII card ID (e.g., DS-7K4M9A).
 */
export function generateShortCardId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `DS-${suffix}`;
}

/**
 * Generates a short uppercase store join code (e.g., DOSE-4K9R).
 */
export function generateStoreJoinCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `DOSE-${suffix}`;
}

/**
 * Generates a unique Idempotency Key matching Firestore ID regex ^[a-zA-Z0-9_\-]+$.
 */
export function generateIdempotencyKey(prefix = 'tx'): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const rand = bytesToHex(bytes);
  return `${prefix}_${Date.now()}_${rand}`;
}

/**
 * Produces a deterministic document ID matching the exact expression inside firestore.rules:
 * storeId + '__' + email.lower().replace('@', '_at_').replace('\\.', '_')
 */
export function buildInviteId(storeId: string, email: string): string {
  const normalized = email
    .trim()
    .toLowerCase()
    .replace(/@/g, '_at_')
    .replace(/\./g, '_');
  return `${storeId}__${normalized}`;
}

export function normalizePhoneEmail(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  return `p_${digits}@phone.dose.dz`;
}

export function sanitizeFirestoreId(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
}

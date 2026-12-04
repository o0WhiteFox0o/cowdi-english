// Mã mời + CSRF nonce đi kèm tham số `state` của Google OAuth
import crypto from 'node:crypto';

const INVITE_CODE_RE = /^[A-Z0-9]{4,12}$/;
const NONCE_RE = /^[a-f0-9]{16,64}$/i;

export function sanitizeInviteCode(raw) {
  const code = String(raw || '').trim().toUpperCase();
  return INVITE_CODE_RE.test(code) ? code : null;
}

export function generateOAuthNonce() {
  return crypto.randomBytes(16).toString('hex');
}

export function encodeOAuthState(inviteCode, nonce = null) {
  const code = sanitizeInviteCode(inviteCode);
  const safeNonce = NONCE_RE.test(String(nonce || '')) ? String(nonce).toLowerCase() : null;
  if (safeNonce && code) return `n:${safeNonce}|inv:${code}`;
  if (safeNonce) return `n:${safeNonce}`;
  return code ? `inv:${code}` : undefined;
}

export function decodeOAuthState(state) {
  const raw = String(state || '');
  const invMatch = /(?:^|\|)inv:([A-Z0-9]{4,12})$/i.exec(raw);
  return invMatch ? invMatch[1].toUpperCase() : null;
}

export function verifyOAuthState(state, expectedNonce) {
  const raw = String(state || '');
  const nonceMatch = /^n:([a-f0-9]{16,64})(?:\||$)/i.exec(raw);
  const nonce = nonceMatch ? nonceMatch[1].toLowerCase() : null;
  const invite = decodeOAuthState(raw);
  if (expectedNonce) {
    const valid = Boolean(nonce && nonce === String(expectedNonce).toLowerCase());
    return { valid, invite: valid ? invite : null };
  }
  return { valid: true, invite };
}

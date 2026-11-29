// Mã mời đi kèm tham số `state` của Google OAuth (GEMINI-INVITE-STARTER-FIX N4)
const INVITE_CODE_RE = /^[A-Z0-9]{4,12}$/;

export function sanitizeInviteCode(raw) {
  const code = String(raw || '').trim().toUpperCase();
  return INVITE_CODE_RE.test(code) ? code : null;
}

export function encodeOAuthState(inviteCode) {
  const code = sanitizeInviteCode(inviteCode);
  return code ? `inv:${code}` : undefined;
}

export function decodeOAuthState(state) {
  const m = /^inv:([A-Z0-9]{4,12})$/i.exec(String(state || ''));
  return m ? m[1].toUpperCase() : null;
}

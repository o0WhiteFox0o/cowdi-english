import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_safe_release_unit_tests';

import { STAFF_ONLY_FEATURES, canUseFeature } from '../../shared/feature-flags.js';
import { createRequireAuth, createRequireFeature } from '../middleware/auth.js';
import { securityHeaders } from '../middleware/security.js';
import { createExchangeCode, consumeExchangeCode } from '../routes/auth.js';
import {
  generateOAuthNonce,
  encodeOAuthState,
  verifyOAuthState,
} from '../utils/oauth-invite-state.js';
import { isQuietHoursVN, isAllowedPushEndpoint } from '../config/push.js';
import { resolveUserDisplayName } from '../utils/friends-manager.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
  return res;
}

test('Luật 1: canUseFeature & createRequireFeature fail-closed', async () => {
  assert.equal(STAFF_ONLY_FEATURES.pvp, true);
  assert.equal(canUseFeature('pvp', { is_admin: 0 }), false);
  assert.equal(canUseFeature('pvp', { is_admin: 1 }), true);
  assert.equal(canUseFeature('unknown_flag', { is_admin: 1 }), false);

  const mockDb = {
    async execute(_sql, [uid]) {
      return [[{ is_admin: uid === 99 ? 1 : 0 }]];
    },
  };

  // Unknown feature → 403 fail-closed kể cả với admin
  {
    const mw = createRequireFeature('nonexistent_feature', mockDb);
    const req = { user: { id: 99 } };
    const res = createMockRes();
    let calledNext = false;
    await mw(req, res, () => { calledNext = true; });
    assert.equal(calledNext, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body?.error, 'feature_locked');
  }

  // Regular user gọi pvp → 403 feature_locked
  {
    const mw = createRequireFeature('pvp', mockDb);
    const req = { user: { id: 1 } };
    const res = createMockRes();
    let calledNext = false;
    await mw(req, res, () => { calledNext = true; });
    assert.equal(calledNext, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body?.error, 'feature_locked');
  }

  // Admin gọi pvp → next()
  {
    const mw = createRequireFeature('pvp', mockDb);
    const req = { user: { id: 99 } };
    const res = createMockRes();
    let calledNext = false;
    await mw(req, res, () => { calledNext = true; });
    assert.equal(calledNext, true);
    assert.equal(req.user.is_admin, 1);
  }
});

test('Luật 2: JWT token_version thu hồi phiên tức thì + one-time exchange code + OAuth CSRF nonce', async () => {
  let dbVersion = 1;
  const mockDb = {
    async execute() {
      return [[{ token_version: dbVersion, is_admin: 0 }]];
    },
  };
  const authMw = createRequireAuth({ db: mockDb, onHeartbeat: null });
  const token = jwt.sign({ id: 7, email: 'a@b.c', tv: 1, is_admin: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });

  // Hợp lệ khi tv === token_version
  {
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = createMockRes();
    let nextCalled = false;
    await authMw(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
  }

  // Sau khi logout (bump token_version → 2), JWT cũ bị từ chối ngay (401)
  dbVersion = 2;
  {
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = createMockRes();
    let nextCalled = false;
    await authMw(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  }

  // One-time exchange code: chỉ đổi được đúng 1 lần
  const code = createExchangeCode({ token, user: { id: 7 }, invite: 'ABCD1234' });
  const first = consumeExchangeCode(code);
  assert.equal(first?.token, token);
  assert.equal(first?.invite, 'ABCD1234');
  const second = consumeExchangeCode(code);
  assert.equal(second, null);

  // OAuth CSRF nonce verification
  const nonce = generateOAuthNonce();
  const state = encodeOAuthState('INV999', nonce);
  assert.deepEqual(verifyOAuthState(state, nonce), { valid: true, invite: 'INV999' });
  assert.deepEqual(verifyOAuthState(state, '0000000000000000'), { valid: false, invite: null });
});

test('Luật 3: resolveUserDisplayName tuyệt đối không fallback về display_name Google', () => {
  const out = resolveUserDisplayName({
    petData: null,
    userNickname: null,
    progressNickname: null,
    displayName: 'Nguyen Van Google Real',
  });
  assert.equal(out, 'Người dùng Cowdi');
  assert.ok(!out.includes('Nguyen Van Google Real'));

  const withNick = resolveUserDisplayName({
    userNickname: 'Bé Mèo',
    displayName: 'Nguyen Van Google Real',
  });
  assert.equal(withNick, 'Bé Mèo');
});

test('Luật 6: Giờ yên lặng VN (21:00–07:00) & whitelist endpoint Push chống SSRF', () => {
  // 14:30 UTC = 21:30 VN → quiet hours
  assert.equal(isQuietHoursVN(new Date('2026-12-03T14:30:00Z')), true);
  // 23:30 UTC = 06:30 VN → quiet hours
  assert.equal(isQuietHoursVN(new Date('2026-12-03T23:30:00Z')), true);
  // 00:05 UTC = 07:05 VN → allowed
  assert.equal(isQuietHoursVN(new Date('2026-12-03T00:05:00Z')), false);
  // 13:55 UTC = 20:55 VN → allowed
  assert.equal(isQuietHoursVN(new Date('2026-12-03T13:55:00Z')), false);

  // Allowed Web Push providers
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc123'), true);
  assert.equal(isAllowedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/xyz'), true);
  assert.equal(isAllowedPushEndpoint('https://web.push.apple.com/Q12345'), true);
  assert.equal(isAllowedPushEndpoint('https://wns2-sg2p.notify.windows.com/w/?token=1'), true);

  // Blocked SSRF / HTTP / internal hosts
  assert.equal(isAllowedPushEndpoint('http://fcm.googleapis.com/fcm/send/abc'), false);
  assert.equal(isAllowedPushEndpoint('https://127.0.0.1/admin'), false);
  assert.equal(isAllowedPushEndpoint('https://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isAllowedPushEndpoint('https://evil.example.com/hook'), false);
  assert.equal(isAllowedPushEndpoint('not-a-url'), false);
});

test('Luật 9: securityHeaders gắn đủ header bảo mật trên /api/*', () => {
  const mw = securityHeaders();
  const req = { path: '/api/minigame/status' };
  const res = createMockRes();
  let nextCalled = false;
  mw(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-frame-options'], 'DENY');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
  assert.ok(res.headers['content-security-policy']?.includes("frame-ancestors 'none'"));
});

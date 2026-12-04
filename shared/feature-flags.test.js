import test from 'node:test';
import assert from 'node:assert/strict';
import { STAFF_ONLY_FEATURES, ARENA_SHOW_MATCHMAKING_UI, canUseFeature } from './feature-flags.js';

test('feature-flags: pvp và voice_files đang khoá cho staff, ẩn matchmaking UI', () => {
  assert.equal(STAFF_ONLY_FEATURES.pvp, true);
  assert.equal(STAFF_ONLY_FEATURES.voice_files, true);
  assert.equal(ARENA_SHOW_MATCHMAKING_UI, false);
  assert.ok(Object.isFrozen(STAFF_ONLY_FEATURES));
});

test('canUseFeature: user thường bị chặn, admin (is_admin hoặc isAdmin) được dùng', () => {
  for (const f of ['pvp', 'voice_files']) {
    assert.equal(canUseFeature(f, null), false);
    assert.equal(canUseFeature(f, { is_admin: 0 }), false);
    assert.equal(canUseFeature(f, { is_admin: 1 }), true);
    assert.equal(canUseFeature(f, { isAdmin: true }), true);
  }
});

test('canUseFeature: fail-closed với feature không khai báo', () => {
  assert.equal(canUseFeature('unknown_feature', { is_admin: 1 }), false);
  assert.equal(canUseFeature('unknown_feature', null), false);
});

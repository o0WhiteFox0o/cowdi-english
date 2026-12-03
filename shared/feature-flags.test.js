import test from 'node:test';
import assert from 'node:assert/strict';
import { STAFF_ONLY_FEATURES, canUseFeature } from './feature-flags.js';

test('feature-flags: arena, league, voice_files đang khoá cho staff', () => {
  assert.equal(STAFF_ONLY_FEATURES.arena, true);
  assert.equal(STAFF_ONLY_FEATURES.league, true);
  assert.equal(STAFF_ONLY_FEATURES.voice_files, true);
  assert.ok(Object.isFrozen(STAFF_ONLY_FEATURES));
});

test('canUseFeature: user thường bị chặn, admin (is_admin hoặc isAdmin) được dùng', () => {
  for (const f of ['arena', 'league', 'voice_files']) {
    assert.equal(canUseFeature(f, null), false);
    assert.equal(canUseFeature(f, { is_admin: 0 }), false);
    assert.equal(canUseFeature(f, { is_admin: 1 }), true);
    assert.equal(canUseFeature(f, { isAdmin: true }), true);
  }
});

test('canUseFeature: tính năng không nằm trong danh sách khoá → mở cho mọi người', () => {
  assert.equal(canUseFeature('mini_games', null), true);
});

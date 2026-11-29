// ============================================================
// Cowdi English — Tests GEMINI-INVITE-STARTER-FIX v1.0 (29/11/2026)
// - Định nghĩa "tài khoản mới" (3.3)
// - POST /api/starter/choose idempotent (T5)
// - PUT /api/pet-data chặn Cowdi khi starter_locked = 'pull' (T4)
// - Migration invites → invite_claims (T10)
// - Một QR dùng cho nhiều người mới (T1), người cũ chỉ được kết bạn (T6)
// ============================================================

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

import {
  isEligibleNewAccount,
  isUntouchedAutoCowdi,
  stripAutoCowdi,
  filterLockedStarterCowdi,
  protectServerGrantedPets,
  migrateLegacyClaims,
  getStarterStatus,
} from '../utils/invite-claims.js';
import { chooseInviteStarter, grantDefaultStarter } from '../utils/gacha-manager.js';
import { createInvitesRouter } from '../routes/invites.js';
import { createStarterRouter } from '../routes/starter.js';
import { encodeOAuthState, decodeOAuthState, sanitizeInviteCode } from '../utils/oauth-invite-state.js';
import { GACHA_CONFIG } from '../../shared/game-config.js';

const DAY = 24 * 60 * 60 * 1000;

function autoCowdi(extra = {}) {
  return {
    instanceId: 'cowdi_1',
    speciesId: 'cowdi',
    customName: 'Cowdi',
    evolution: 0,
    skills: { listening: 0, speaking: 0, reading: 0, writing: 0 },
    totalXpEarned: 0,
    source: 'starter',
    ...extra,
  };
}

// ── Fake DB dùng chung ──────────────────────────────────────────────────────
function createFakeDb({ users = [], progress = [], invites = [], claims = [] } = {}) {
  const state = {
    users: users.map((u) => ({ created_at: new Date().toISOString(), friend_code: null, nickname: null, ...u })),
    progress: progress.map((p) => ({ lessons_completed: 0, completed_lessons: null, pet_data: null, starter_locked: null, ...p })),
    invites: invites.map((i) => ({ is_personal: 0, creator_seen_at: null, claimed_by: null, ...i })),
    claims: claims.map((c, idx) => ({ id: idx + 1, starter_choice: null, starter_species: null, rewarded_sender: 0, flagged: 0, ...c })),
    friendships: [],
    gachaHistory: [],
    events: [],
  };
  const prog = (uid) => state.progress.find((p) => p.user_id === uid);

  async function execute(sql, params = []) {
    const q = sql.replace(/\s+/g, ' ').trim();

    // ensureGachaSchema
    if (/^CREATE TABLE IF NOT EXISTS gacha_history/i.test(q)) return [{}];
    if (/INFORMATION_SCHEMA\.COLUMNS/i.test(q) && /starter_choice/.test(q)) {
      return [[{ COLUMN_NAME: 'starter_choice' }, { COLUMN_NAME: 'starter_species' }]];
    }

    // invites
    if (/^SELECT sender_id, expires_at, created_at, is_personal, creator_seen_at, creator_ip, creator_device_hash FROM invites WHERE code = \?/i.test(q)) {
      const row = state.invites.find((i) => i.code === params[0]);
      return [row ? [row] : []];
    }
    if (/^SELECT sender_id FROM invites WHERE code = \?/i.test(q)) {
      const row = state.invites.find((i) => i.code === params[0]);
      return [row ? [row] : []];
    }

    // invite_claims
    if (/^SELECT id, code, sender_id, starter_choice, starter_species FROM invite_claims WHERE claimed_by = \? LIMIT 1/i.test(q)) {
      const row = state.claims.find((c) => c.claimed_by === params[0]);
      return [row ? [{ ...row }] : []];
    }
    if (/^INSERT INTO invite_claims \(code, sender_id, claimed_by, claim_ip, claim_device_hash, flagged\)/i.test(q)) {
      const [code, sender_id, claimed_by, claim_ip, claim_device_hash, flagged] = params;
      if (state.claims.some((c) => c.claimed_by === claimed_by)) {
        const err = new Error('Duplicate entry'); err.code = 'ER_DUP_ENTRY'; throw err;
      }
      state.claims.push({ id: state.claims.length + 1, code, sender_id, claimed_by, claim_ip, claim_device_hash, flagged, starter_choice: null, starter_species: null, rewarded_sender: 0 });
      return [{ affectedRows: 1 }];
    }
    if (/^UPDATE invite_claims SET starter_choice = 'pending' WHERE id = \? AND starter_choice IS NULL/i.test(q)) {
      const c = state.claims.find((x) => x.id === params[0] && x.starter_choice == null);
      if (!c) return [{ affectedRows: 0 }];
      c.starter_choice = 'pending';
      return [{ affectedRows: 1 }];
    }
    if (/^UPDATE invite_claims SET starter_choice = NULL WHERE id = \? AND starter_choice = 'pending'/i.test(q)) {
      const c = state.claims.find((x) => x.id === params[0] && x.starter_choice === 'pending');
      if (c) c.starter_choice = null;
      return [{ affectedRows: c ? 1 : 0 }];
    }
    if (/^UPDATE invite_claims SET starter_choice = \?, starter_species = \? WHERE id = \?/i.test(q)) {
      const [choice, species, id] = params;
      const c = state.claims.find((x) => x.id === id);
      c.starter_choice = choice;
      c.starter_species = species;
      return [{ affectedRows: 1 }];
    }

    // users / user_progress
    if (/^SELECT created_at FROM users WHERE id = \?/i.test(q)) {
      const u = state.users.find((x) => x.id === params[0]);
      return [u ? [{ created_at: u.created_at }] : []];
    }
    if (/^SELECT lessons_completed, completed_lessons FROM user_progress WHERE user_id = \?/i.test(q)) {
      const p = prog(params[0]);
      return [p ? [p] : []];
    }
    if (/^SELECT pet_data, starter_locked FROM user_progress WHERE user_id = \?/i.test(q)) {
      const p = prog(params[0]);
      return [p ? [{ pet_data: p.pet_data, starter_locked: p.starter_locked }] : []];
    }
    if (/^SELECT pet_data FROM user_progress WHERE user_id = \?/i.test(q)) {
      const p = prog(params[0]);
      return [p ? [{ pet_data: p.pet_data }] : []];
    }
    if (/^UPDATE user_progress SET pet_data = \? WHERE user_id = \?/i.test(q)) {
      prog(params[1]).pet_data = params[0];
      return [{ affectedRows: 1 }];
    }
    if (/^INSERT INTO user_progress \(user_id, pet_data\) VALUES/i.test(q)) {
      state.progress.push({ user_id: params[0], pet_data: params[1], lessons_completed: 0, starter_locked: null });
      return [{ affectedRows: 1 }];
    }
    if (/^UPDATE user_progress SET starter_locked = 'pull' WHERE user_id = \?/i.test(q)) {
      prog(params[0]).starter_locked = 'pull';
      return [{ affectedRows: 1 }];
    }

    // friendships (createAutoFriendshipFromInvite)
    if (/^SELECT status, requested_by, blocked_by FROM friendships WHERE user_low = \? AND user_high = \?/i.test(q) ||
        /^SELECT status, blocked_by FROM friendships WHERE user_low = \? AND user_high = \?/i.test(q) ||
        /^SELECT status FROM friendships WHERE user_low = \? AND user_high = \?/i.test(q)) {
      const [low, high] = params;
      const row = state.friendships.find((f) => f.user_low === low && f.user_high === high);
      return [row ? [row] : []];
    }
    if (/^INSERT INTO friendships/i.test(q)) {
      const [user_low, user_high, requested_by] = params;
      state.friendships.push({ user_low, user_high, status: 'accepted', requested_by, blocked_by: null });
      return [{ affectedRows: 1 }];
    }
    if (/^UPDATE friendships/i.test(q)) return [{ affectedRows: 1 }];

    if (/^INSERT INTO gacha_history/i.test(q)) {
      state.gachaHistory.push(params);
      return [{ affectedRows: 1 }];
    }
    if (/^INSERT INTO app_events/i.test(q)) {
      state.events.push(params);
      return [{ affectedRows: 1 }];
    }
    throw new Error(`Unhandled SQL in invite-starter fake DB: ${q}`);
  }

  async function query(sql) {
    const q = sql.replace(/\s+/g, ' ').trim();
    if (/^INSERT IGNORE INTO invite_claims/i.test(q) && /FROM invites WHERE claimed_by IS NOT NULL/i.test(q)) {
      let affected = 0;
      for (const inv of state.invites.filter((i) => i.claimed_by != null)) {
        if (state.claims.some((c) => c.claimed_by === inv.claimed_by)) continue;
        state.claims.push({
          id: state.claims.length + 1,
          code: inv.code,
          sender_id: inv.sender_id,
          claimed_by: inv.claimed_by,
          flagged: inv.flagged || 0,
          starter_choice: inv.starter_choice || 'legacy',
          starter_species: inv.starter_species || null,
          rewarded_sender: inv.rewarded_sender || 0,
        });
        affected++;
      }
      return [{ affectedRows: affected }];
    }
    throw new Error(`Unhandled query in invite-starter fake DB: ${q}`);
  }

  return { state, execute, query };
}

function fakeAuth(req, _res, next) {
  req.user = { id: Number(req.headers['x-test-uid'] || 1) };
  next();
}

async function withApp(db, fn) {
  const app = express();
  app.use(express.json());
  const noSchema = async () => {};
  app.use('/api/invites', createInvitesRouter({ db, authMiddleware: fakeAuth, ensureSchema: noSchema }));
  app.use('/api/starter', createStarterRouter({ db, authMiddleware: fakeAuth, ensureSchema: noSchema }));
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function post(base, path, uid, body = {}) {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-uid': String(uid) },
    body: JSON.stringify(body),
  });
}

// ── 3.3 Định nghĩa tài khoản mới ───────────────────────────────────────────
describe('3.3 — Định nghĩa "tài khoản mới"', () => {
  const now = new Date('2026-11-29T10:00:00+07:00');

  it('đủ điều kiện khi chưa có claim, 0 bài và tạo chưa quá 7 ngày', () => {
    const r = isEligibleNewAccount({ hasClaim: false, lessonsCompleted: 0, accountCreatedAt: new Date(now - 2 * DAY), now });
    assert.deepEqual(r, { eligible: true, reason: null });
  });

  it('không đủ điều kiện nếu đã được mời', () => {
    const r = isEligibleNewAccount({ hasClaim: true, lessonsCompleted: 0, accountCreatedAt: now, now });
    assert.equal(r.eligible, false);
    assert.equal(r.reason, 'already_invited');
  });

  it('không đủ điều kiện nếu đã học ≥1 bài (T6)', () => {
    const r = isEligibleNewAccount({ hasClaim: false, lessonsCompleted: 1, accountCreatedAt: now, now });
    assert.equal(r.reason, 'has_lessons');
  });

  it('không đủ điều kiện nếu tài khoản tạo quá 7 ngày', () => {
    const r = isEligibleNewAccount({ hasClaim: false, lessonsCompleted: 0, accountCreatedAt: new Date(now - 8 * DAY), now });
    assert.equal(r.reason, 'account_too_old');
  });

  it('đúng 7 ngày vẫn còn đủ điều kiện', () => {
    const r = isEligibleNewAccount({ hasClaim: false, lessonsCompleted: 0, accountCreatedAt: new Date(now - 7 * DAY), now });
    assert.equal(r.eligible, true);
  });
});

// ── 3.3 Xử lý Cowdi tự tạo ─────────────────────────────────────────────────
describe('3.3 — Cowdi tự tạo & starter_locked', () => {
  it('isUntouchedAutoCowdi chỉ đúng với Cowdi 0 XP, chưa tiến hoá', () => {
    assert.equal(isUntouchedAutoCowdi(autoCowdi()), true);
    assert.equal(isUntouchedAutoCowdi(autoCowdi({ source: undefined })), true);
    assert.equal(isUntouchedAutoCowdi(autoCowdi({ evolution: 1 })), false);
    assert.equal(isUntouchedAutoCowdi(autoCowdi({ totalXpEarned: 5 })), false);
    assert.equal(isUntouchedAutoCowdi(autoCowdi({ skills: { listening: 2 } })), false);
    assert.equal(isUntouchedAutoCowdi(autoCowdi({ source: 'gacha' })), false);
  });

  it('stripAutoCowdi xoá Cowdi tự tạo + Khăn Bạn Đầu Tiên', () => {
    const { petData, removed } = stripAutoCowdi({
      activePetId: 'cowdi_1',
      collection: { cowdi_1: autoCowdi() },
      ownedItems: [GACHA_CONFIG.FIRST_FRIEND_SCARF_ID, 'hat_x'],
    });
    assert.deepEqual(removed, ['cowdi_1']);
    assert.deepEqual(petData.collection, {});
    assert.deepEqual(petData.ownedItems, ['hat_x']);
    assert.equal(petData.activePetId, null);
  });

  it('stripAutoCowdi giữ Cowdi đã có XP hoặc khi có pet khác', () => {
    const a = stripAutoCowdi({ collection: { cowdi_1: autoCowdi({ totalXpEarned: 10 }) } });
    assert.deepEqual(a.removed, []);
    const b = stripAutoCowdi({ collection: { cowdi_1: autoCowdi(), foxie_1: { speciesId: 'foxie' } } });
    assert.deepEqual(b.removed, []);
  });

  it('PUT /api/pet-data: starter_locked=pull bỏ Cowdi khởi đầu mà DB chưa có (T4)', () => {
    const oldData = { activePetId: 'foxie_9', collection: { foxie_9: { speciesId: 'foxie', source: 'starter_pull' } }, ownedItems: [] };
    const clean = {
      activePetId: 'cowdi_1',
      collection: {
        cowdi_1: autoCowdi(),
        foxie_9: { speciesId: 'foxie', source: 'starter_pull' },
      },
      ownedItems: [GACHA_CONFIG.FIRST_FRIEND_SCARF_ID],
    };
    const { removed } = filterLockedStarterCowdi(clean, oldData, 'pull');
    assert.deepEqual(removed, ['cowdi_1']);
    assert.equal(clean.collection.cowdi_1, undefined);
    assert.equal(clean.activePetId, 'foxie_9');
    assert.deepEqual(clean.ownedItems, []);
  });

  it('PUT /api/pet-data: không khoá thì giữ nguyên Cowdi', () => {
    const clean = { activePetId: 'cowdi_1', collection: { cowdi_1: autoCowdi() } };
    const { removed } = filterLockedStarterCowdi(clean, null, null);
    assert.deepEqual(removed, []);
    assert.ok(clean.collection.cowdi_1);
  });

  it('PUT /api/pet-data: Cowdi đã có sẵn trong DB không bị xoá', () => {
    const oldData = { collection: { cowdi_1: autoCowdi({ totalXpEarned: 50 }) } };
    const clean = { activePetId: 'cowdi_1', collection: { cowdi_1: autoCowdi({ totalXpEarned: 60 }) } };
    filterLockedStarterCowdi(clean, oldData, 'pull');
    assert.ok(clean.collection.cowdi_1);
  });

  it('protectServerGrantedPets: không cho xoá trắng bộ sưu tập và giữ pet quay khởi đầu', () => {
    const oldData = { activePetId: 'foxie_9', collection: { foxie_9: { speciesId: 'foxie', source: 'starter_pull' } } };
    const empty = { activePetId: null, collection: {} };
    protectServerGrantedPets(empty, oldData);
    assert.ok(empty.collection.foxie_9);
    assert.equal(empty.activePetId, 'foxie_9');

    const stale = { activePetId: 'leo_2', collection: { leo_2: { speciesId: 'leo', source: 'gacha' } } };
    protectServerGrantedPets(stale, oldData);
    assert.ok(stale.collection.foxie_9, 'pet quay khởi đầu không được mất do client cũ');
  });
});

// ── Migration ──────────────────────────────────────────────────────────────
describe('Migration invites → invite_claims (T10)', () => {
  it('chép thiệp đã nhận, giữ rewarded_sender/flagged/starter_choice, idempotent', async () => {
    const db = createFakeDb({
      invites: [
        { code: 'OLD00001', sender_id: 1, claimed_by: 2, rewarded_sender: 1, flagged: 0, starter_choice: 'pull', starter_species: 'foxie' },
        { code: 'OLD00002', sender_id: 1, claimed_by: 3, rewarded_sender: 0, flagged: 1 },
        { code: 'OLD00003', sender_id: 1, claimed_by: null },
      ],
    });
    const first = await migrateLegacyClaims(db);
    assert.equal(first, 2);
    assert.equal(db.state.claims.length, 2);
    const c2 = db.state.claims.find((c) => c.claimed_by === 2);
    assert.equal(c2.rewarded_sender, 1);
    assert.equal(c2.starter_choice, 'pull');
    assert.equal(c2.starter_species, 'foxie');
    const c3 = db.state.claims.find((c) => c.claimed_by === 3);
    assert.equal(c3.flagged, 1);
    assert.equal(c3.starter_choice, 'legacy', 'thiệp cũ không có lựa chọn ⇒ không bị hỏi lại');

    const second = await migrateLegacyClaims(db);
    assert.equal(second, 0);
    assert.equal(db.state.claims.length, 2);
  });
});

// ── Chọn pet khởi đầu ──────────────────────────────────────────────────────
describe('POST /api/starter/choose — idempotent (T5)', () => {
  it('chọn Quay 2 lần chỉ quay 1 lần; Cowdi tự tạo bị xoá; khoá starter_locked', async () => {
    const db = createFakeDb({
      users: [{ id: 2 }],
      progress: [{ user_id: 2, pet_data: JSON.stringify({ activePetId: 'cowdi_1', collection: { cowdi_1: autoCowdi() }, ownedItems: [] }) }],
      claims: [{ code: 'PERS0001', sender_id: 1, claimed_by: 2 }],
    });
    const r1 = await chooseInviteStarter({ userId: 2, choice: 'pull', db });
    assert.equal(r1.ok, true);
    assert.equal(r1.already, false);
    assert.notEqual(r1.starter.speciesId, 'cowdi');
    assert.deepEqual(Object.keys(r1.petData.collection), [r1.starter.instanceId]);
    assert.equal(db.state.progress[0].starter_locked, 'pull');

    const r2 = await chooseInviteStarter({ userId: 2, choice: 'cowdi', db });
    assert.equal(r2.ok, true);
    assert.equal(r2.already, true);
    assert.equal(r2.starter.choice, 'pull');
    assert.equal(r2.starter.speciesId, r1.starter.speciesId);
    assert.equal(db.state.gachaHistory.length, 1);
  });

  it('2 request đồng thời không quay 2 lần', async () => {
    const db = createFakeDb({
      users: [{ id: 5 }],
      progress: [{ user_id: 5, pet_data: null }],
      claims: [{ code: 'PERS0001', sender_id: 1, claimed_by: 5 }],
    });
    const [a, b] = await Promise.all([
      chooseInviteStarter({ userId: 5, choice: 'pull', db }),
      chooseInviteStarter({ userId: 5, choice: 'pull', db }),
    ]);
    const okCount = [a, b].filter((r) => r.ok && !r.already).length;
    assert.equal(okCount, 1);
    assert.equal(db.state.gachaHistory.length, 1);
  });

  it('chọn Cowdi tặng Khăn Bạn Đầu Tiên và không khoá', async () => {
    const db = createFakeDb({
      users: [{ id: 6 }],
      progress: [{ user_id: 6, pet_data: null }],
      claims: [{ code: 'PERS0001', sender_id: 1, claimed_by: 6 }],
    });
    const r = await chooseInviteStarter({ userId: 6, choice: 'cowdi', db });
    assert.equal(r.starter.speciesId, 'cowdi');
    assert.ok(r.petData.ownedItems.includes(GACHA_CONFIG.FIRST_FRIEND_SCARF_ID));
    assert.equal(db.state.progress[0].starter_locked, null);
  });

  it('không có claim ⇒ 404; lựa chọn sai ⇒ 400', async () => {
    const db = createFakeDb({ users: [{ id: 7 }], progress: [{ user_id: 7 }] });
    assert.equal((await chooseInviteStarter({ userId: 7, choice: 'pull', db })).status, 404);
    assert.equal((await chooseInviteStarter({ userId: 7, choice: 'x', db })).status, 400);
  });
});

describe('POST /api/starter/default — người tự đăng ký (T7)', () => {
  it('cấp Cowdi khi rỗng và không có claim; gọi lại idempotent', async () => {
    const db = createFakeDb({ users: [{ id: 8 }], progress: [{ user_id: 8 }] });
    const r1 = await grantDefaultStarter({ userId: 8, db });
    assert.equal(r1.ok, true);
    assert.equal(r1.already, false);
    assert.equal(Object.values(r1.petData.collection)[0].speciesId, 'cowdi');
    const r2 = await grantDefaultStarter({ userId: 8, db });
    assert.equal(r2.already, true);
    assert.equal(Object.keys(r2.petData.collection).length, 1);
  });

  it('có claim đang chờ chọn ⇒ không tự cấp Cowdi', async () => {
    const db = createFakeDb({
      users: [{ id: 9 }],
      progress: [{ user_id: 9 }],
      claims: [{ code: 'PERS0001', sender_id: 1, claimed_by: 9 }],
    });
    const r = await grantDefaultStarter({ userId: 9, db });
    assert.equal(r.ok, false);
    assert.equal(r.pendingInvite, 'PERS0001');
    const status = await getStarterStatus(9, { db });
    assert.equal(status.pendingInvite, 'PERS0001');
    assert.equal(status.hasPet, false);
  });
});

// ── Luồng HTTP ─────────────────────────────────────────────────────────────
describe('Mã mời cá nhân dùng nhiều lần (T1, T6)', () => {
  it('3 tài khoản mới quét cùng 1 QR ⇒ cả 3 nhận được và kết bạn với người mời', async () => {
    const db = createFakeDb({
      users: [{ id: 1, nickname: 'Sonny' }, { id: 11 }, { id: 12 }, { id: 13 }],
      progress: [{ user_id: 11 }, { user_id: 12 }, { user_id: 13 }],
      invites: [{ code: 'PERS0001', sender_id: 1, is_personal: 1, expires_at: null, created_at: '2026-01-01T00:00:00Z' }],
    });
    await withApp(db, async (base) => {
      for (const uid of [11, 12, 13]) {
        const res = await post(base, '/api/invites/PERS0001/claim', uid);
        assert.equal(res.status, 200, `user ${uid} phải nhận được`);
        const status = await (await fetch(`${base}/api/starter/status`, { headers: { 'x-test-uid': String(uid) } })).json();
        assert.equal(status.pendingInvite, 'PERS0001');
      }
      assert.equal(db.state.claims.length, 3);
      assert.equal(db.state.friendships.length, 3);

      // Gọi lại cùng mã ⇒ idempotent
      const again = await (await post(base, '/api/invites/PERS0001/claim', 11)).json();
      assert.equal(again.already, true);

      // Bước 2: chọn pet
      const chosen = await (await post(base, '/api/starter/choose', 12, { choice: 'pull' })).json();
      assert.equal(chosen.ok, true);
      assert.ok(chosen.petData.collection[chosen.starter.instanceId]);
    });
  });

  it('thiệp cũ còn hạn vẫn nhận được, kèm starterChoice trong body (tương thích)', async () => {
    const db = createFakeDb({
      users: [{ id: 1 }, { id: 21 }],
      progress: [{ user_id: 21 }],
      invites: [{ code: 'CARD0001', sender_id: 1, is_personal: 0, expires_at: new Date(Date.now() + DAY).toISOString(), created_at: new Date(Date.now() - 3 * DAY).toISOString() }],
    });
    await withApp(db, async (base) => {
      const res = await post(base, '/api/invites/CARD0001/claim', 21, { starterChoice: 'cowdi' });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.starter.speciesId, 'cowdi');
    });
  });

  it('tài khoản đã học bài ⇒ 409 NOT_ELIGIBLE (chỉ kết bạn)', async () => {
    const db = createFakeDb({
      users: [{ id: 1 }, { id: 31 }],
      progress: [{ user_id: 31, lessons_completed: 2 }],
      invites: [{ code: 'PERS0001', sender_id: 1, is_personal: 1, expires_at: null, created_at: '2026-01-01T00:00:00Z' }],
    });
    await withApp(db, async (base) => {
      const res = await post(base, '/api/invites/PERS0001/claim', 31);
      assert.equal(res.status, 409);
      assert.equal((await res.json()).code, 'NOT_ELIGIBLE');
      assert.equal(db.state.claims.length, 0);
    });
  });

  it('đã được mời bằng mã khác ⇒ 409; tự nhận mã của mình ⇒ 400; thiệp hết hạn ⇒ 410', async () => {
    const db = createFakeDb({
      users: [{ id: 1 }, { id: 2 }, { id: 41 }, { id: 42 }],
      progress: [{ user_id: 41 }, { user_id: 42 }],
      invites: [
        { code: 'PERSAAAA', sender_id: 1, is_personal: 1, expires_at: null, created_at: '2026-01-01' },
        { code: 'PERSBBBB', sender_id: 2, is_personal: 1, expires_at: null, created_at: '2026-01-01' },
        { code: 'CARDOLD1', sender_id: 2, is_personal: 0, expires_at: new Date(Date.now() - DAY).toISOString(), created_at: '2026-01-01' },
      ],
    });
    await withApp(db, async (base) => {
      assert.equal((await post(base, '/api/invites/PERSAAAA/claim', 41)).status, 200);
      assert.equal((await post(base, '/api/invites/PERSBBBB/claim', 41)).status, 409);
      assert.equal((await post(base, '/api/invites/PERSAAAA/claim', 1)).status, 400);
      assert.equal((await post(base, '/api/invites/CARDOLD1/claim', 42)).status, 410);
    });
  });
});

describe('OAuth state mang mã mời (N4)', () => {
  it('mã hoá / giải mã state an toàn', () => {
    assert.equal(encodeOAuthState('abcd2345'), 'inv:ABCD2345');
    assert.equal(decodeOAuthState('inv:ABCD2345'), 'ABCD2345');
    assert.equal(encodeOAuthState('<script>'), undefined);
    assert.equal(decodeOAuthState('random'), null);
    assert.equal(sanitizeInviteCode('ab'), null);
  });
});

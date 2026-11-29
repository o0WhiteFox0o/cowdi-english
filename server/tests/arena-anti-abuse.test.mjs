import test from 'node:test';
import assert from 'node:assert/strict';
import {
  vnDayStartSec,
  vnWeekStartSec,
  evaluatePair,
  sideEngagement,
  isEngagedOpponent,
  isNewAccount,
  computeFriendRoomRewards,
  loadPairStatsForUsers,
  getPairStatsFromMap,
  sanitizeDeviceId,
  sameDevice,
} from '../utils/arena-anti-abuse.js';
import {
  createFriendRoom,
  respondFriendRoom,
  forfeitFriendRoom,
  submitFriendRoomStep,
} from '../utils/arena-manager.js';
import {
  enqueueForTest,
  scanMatchmakingQueue,
  clearMatchmakingQueue,
} from '../realtime/matchmaking.js';

const DAY = 24 * 3600 * 1000;
const OLD_ACCOUNT = '2025-01-01T00:00:00Z';

// ── Mốc ngày / tuần giờ Việt Nam ──────────────────────────────
test('AB-01: Ngày/tuần tính theo giờ VN (UTC+7), không theo UTC', () => {
  // 2026-11-29 18:30 UTC = 2026-11-30 01:30 giờ VN (thứ Hai)
  const now = Date.UTC(2026, 10, 29, 18, 30);
  assert.equal(vnDayStartSec(now) * 1000, Date.UTC(2026, 10, 29, 17, 0)); // 00:00 VN 30/11
  assert.equal(vnWeekStartSec(now) * 1000, Date.UTC(2026, 10, 29, 17, 0)); // thứ Hai 30/11
  // 2026-11-29 10:00 UTC = 17:00 VN Chủ nhật 29/11 → tuần bắt đầu thứ Hai 23/11
  const sun = Date.UTC(2026, 10, 29, 10, 0);
  assert.equal(vnDayStartSec(sun) * 1000, Date.UTC(2026, 10, 28, 17, 0));
  assert.equal(vnWeekStartSec(sun) * 1000, Date.UTC(2026, 10, 22, 17, 0));
});

// ── Quyết định cặp đấu ───────────────────────────────────────
test('AB-02: evaluatePair — cooldown 10 phút, 2 trận/ngày (trận 2 = 50%), 6 trận/tuần, cùng thiết bị', () => {
  const now = Date.now();
  const fresh = evaluatePair({ rewardedToday: 0, rewardedWeek: 0, lastMatchAtMs: 0 }, { nowMs: now });
  assert.deepEqual([fresh.rewarded, fresh.ratio, fresh.cooldownActive], [true, 1, false]);

  const second = evaluatePair({ rewardedToday: 1, rewardedWeek: 1, lastMatchAtMs: now - 5 * 60000 }, { nowMs: now });
  assert.equal(second.rewarded, true);
  assert.equal(second.ratio, 0.5);
  assert.equal(second.cooldownActive, true);

  const afterCooldown = evaluatePair({ rewardedToday: 1, rewardedWeek: 1, lastMatchAtMs: now - 11 * 60000 }, { nowMs: now });
  assert.equal(afterCooldown.cooldownActive, false);

  const dayCap = evaluatePair({ rewardedToday: 2, rewardedWeek: 2, lastMatchAtMs: 0 }, { nowMs: now });
  assert.deepEqual([dayCap.rewarded, dayCap.reason], [false, 'pair_day_limit']);

  const weekCap = evaluatePair({ rewardedToday: 0, rewardedWeek: 6, lastMatchAtMs: 0 }, { nowMs: now });
  assert.deepEqual([weekCap.rewarded, weekCap.reason], [false, 'pair_week_limit']);

  const dev = evaluatePair(null, { sameDevice: true, nowMs: now });
  assert.deepEqual([dev.rewarded, dev.reason], [false, 'same_device']);
});

test('AB-03: deviceId được làm sạch; chuỗi rỗng không bị coi là cùng thiết bị', () => {
  assert.equal(sanitizeDeviceId('abc'), null);
  assert.equal(sanitizeDeviceId('<script>alert(1)</script>'), null);
  assert.equal(sanitizeDeviceId('a1b2c3d4e5f6'), 'a1b2c3d4e5f6');
  assert.equal(sameDevice(null, null), false);
  assert.equal(sameDevice('', ''), false);
  assert.equal(sameDevice('a1b2c3d4e5f6', 'a1b2c3d4e5f6'), true);
});

// ── Mức độ tham gia & tài khoản mới ─────────────────────────
test('AB-04: Câu hết giờ (choice = -1) không tính là đã trả lời', () => {
  const side = { answers: [false, false, true, false, false, false], choices: [-1, -1, 2, 1, -1, -1] };
  assert.deepEqual(sideEngagement(side), { answered: 2, correct: 1 });
  assert.equal(isEngagedOpponent(side), false);
  assert.equal(isEngagedOpponent({ answers: [false, false, false, false, false], choices: [0, 1, 2, 3, 0] }), true);
  assert.equal(isEngagedOpponent({ answers: [true, true, true], choices: [0, 1, 2] }), true); // ≥3 đúng
});

test('AB-05: Tài khoản mới = tạo < 3 ngày hoặc < 3 bài học', () => {
  const now = Date.now();
  assert.equal(isNewAccount({ accountCreatedAt: new Date(now - DAY), lessonsCompleted: 20 }, now), true);
  assert.equal(isNewAccount({ accountCreatedAt: OLD_ACCOUNT, lessonsCompleted: 1 }, now), true);
  assert.equal(isNewAccount({ accountCreatedAt: OLD_ACCOUNT, lessonsCompleted: 10 }, now), false);
  assert.equal(isNewAccount({ accountCreatedAt: null, lessonsCompleted: null }, now), false);
});

// ── Công thức thưởng ─────────────────────────────────────────
function mkRoom(over = {}) {
  const player = (id, extra = {}) => ({
    userId: id, tier: 'silver', accountCreatedAt: OLD_ACCOUNT, lessonsCompleted: 10,
    answers: Array(10).fill(false), choices: Array(10).fill(0), ...extra,
  });
  return {
    roomId: 'fr_test',
    hasTicket: true,
    rewardRatio: 1,
    challenger: player(1, { answers: Array(10).fill(true) }),
    opponent: player(2),
    ...over,
  };
}

test('AB-06: Thưởng đủ khi đối thủ chơi thật; trận thứ 2 trong ngày nhận 50%', () => {
  const full = computeFriendRoomRewards(mkRoom(), 'challenger');
  assert.equal(full.chMilk, 28); // 10*2 + 8
  assert.equal(full.chLpDelta, 20);
  assert.equal(full.oppLpDelta, -12);
  assert.equal(full.chWinCounts, true);

  const half = computeFriendRoomRewards(mkRoom({ rewardRatio: 0.5 }), 'challenger');
  assert.equal(half.chMilk, 14);
  assert.equal(half.chLpDelta, 10);
  assert.equal(half.oppLpDelta, -6);
  assert.ok(half.notes.includes('second_pair_match'));
});

test('AB-07: Đối thủ không chơi (<5 câu trả lời, <3 đúng) → người thắng không có thưởng thắng, người thua vẫn mất LP', () => {
  const room = mkRoom();
  room.opponent.answers = [false, false];
  room.opponent.choices = [1, -1];
  const r = computeFriendRoomRewards(room, 'challenger');
  assert.equal(r.chLpDelta, 0);
  assert.equal(r.chMilk, 20); // chỉ Sữa câu đúng, không +8
  assert.equal(r.chWinCounts, false); // không tính vào rương tuần
  assert.equal(r.oppLpDelta, -12);
});

test('AB-08: Thắng tài khoản mới → tính như thắng bot (50% LP, +4 Sữa)', () => {
  const room = mkRoom();
  room.opponent.accountCreatedAt = new Date().toISOString();
  const r = computeFriendRoomRewards(room, 'challenger');
  assert.equal(r.chLpDelta, 10);
  assert.equal(r.chMilk, 24);
  assert.ok(r.notes.includes('opponent_new_account'));
});

test('AB-09: Trận giao hữu (hasTicket = false) → 0 LP, 0 Sữa', () => {
  const r = computeFriendRoomRewards(mkRoom({ hasTicket: false }), 'challenger');
  assert.deepEqual([r.chLpDelta, r.oppLpDelta, r.chMilk, r.oppMilk, r.chWinCounts], [0, 0, 0, 0, false]);
});

// ── Mock DB dùng chung ───────────────────────────────────────
function makeMockDb({ pairRows = [] } = {}) {
  const ledgerRows = [];
  const matchRows = [];
  const todayStr = new Date().toISOString().split('T')[0];
  const exec = async (sql, params = []) => {
    if (sql.includes('SELECT * FROM arena_profiles')) {
      return [[{
        user_id: params[0], tickets: 5, lp: 250, tier: 'silver', wins_this_week: 0,
        claimed_weekly_chests: '[]', last_ticket_refill: todayStr, last_weekly_reset: todayStr, season_id: 'season_1',
      }]];
    }
    if (sql.includes('SELECT tickets, lp, wins_this_week FROM arena_profiles')) {
      return [[{ tickets: 5, lp: 250, wins_this_week: 0 }]];
    }
    if (sql.includes('FROM users u')) {
      return [[{
        display_name: `User ${params[0]}`,
        account_created_at: OLD_ACCOUNT,
        lessons_completed: 10,
        pet_data: JSON.stringify({ activePet: { speciesId: 'cowdi', evolution: 1 } }),
      }]];
    }
    if (sql.includes('rewarded_today')) return [pairRows];
    if (sql.includes('INSERT INTO wallet_ledger')) { ledgerRows.push(params); return [{ affectedRows: 1 }]; }
    if (sql.includes('INSERT INTO arena_matches')) { matchRows.push(params); return [{ insertId: 77 }]; }
    if (sql.trim().startsWith('SELECT')) return [[]];
    return [{ affectedRows: 1 }];
  };
  const conn = {
    beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release: () => {},
    execute: exec, query: exec,
  };
  return { execute: exec, query: exec, getConnection: async () => conn, ledgerRows, matchRows };
}

const nowSec = () => Math.floor(Date.now() / 1000);

test('AB-10: Mời bạn khi cặp đã đủ 2 trận có thưởng hôm nay → tự hạ thành giao hữu kèm thông báo', async () => {
  const db = makeMockDb({
    pairRows: [{ challenger_id: 202, opponent_id: 101, rewarded_today: 2, rewarded_week: 2, last_at: nowSec() - 3600 }],
  });
  const room = await createFriendRoom({ userId: 101, friendId: 202, hasTicket: true, petSnapshot: {} }, db);
  assert.equal(room.hasTicket, false);
  assert.equal(room.downgradeReason, 'pair_day_limit');
  assert.match(room.downgradeMessage, /giao hữu/);
});

test('AB-11: Mời bạn trận có thưởng thứ 2 (tính cả chiều ngược lại) → hệ số 50%', async () => {
  const db = makeMockDb({
    pairRows: [{ challenger_id: 202, opponent_id: 101, rewarded_today: 1, rewarded_week: 3, last_at: nowSec() - 3600 }],
  });
  const room = await createFriendRoom({ userId: 101, friendId: 202, hasTicket: true, petSnapshot: {} }, db);
  assert.equal(room.hasTicket, true);
  assert.equal(room.rewardRatio, 0.5);
});

test('AB-12: Hai tài khoản cùng thiết bị → khi nhận lời mời, trận thành giao hữu và không cộng thưởng', async () => {
  const db = makeMockDb();
  const room = await createFriendRoom({
    userId: 101, friendId: 202, hasTicket: true, petSnapshot: {}, deviceId: 'samedevice123',
  }, db);
  assert.equal(room.hasTicket, true);
  const accepted = await respondFriendRoom(room.roomId, 202, { accept: true, deviceId: 'samedevice123' }, db);
  assert.equal(accepted.hasTicket, false);
  assert.equal(accepted.downgradeReason, 'same_device');
  for (let i = 0; i < 6; i += 1) {
    submitFriendRoomStep(room.roomId, 101, { questionIndex: i, choice: 0 });
    submitFriendRoomStep(room.roomId, 202, { questionIndex: i, choice: 1 });
  }
  const res = await forfeitFriendRoom(room.roomId, 202, db);
  assert.equal(res.result.challengerLpDelta, 0);
  assert.equal(res.result.challengerRewardMilk, 0);
  assert.equal(db.ledgerRows.length, 0);
  assert.equal(db.matchRows[0][2], 0); // has_ticket = 0 → không tính vào giới hạn cặp
});

test('AB-13: Bỏ trận sau khi đã chơi ≥5 câu → người thắng vẫn nhận thưởng thắng', async () => {
  const db = makeMockDb();
  const room = await createFriendRoom({ userId: 101, friendId: 202, hasTicket: true, petSnapshot: {} }, db);
  await respondFriendRoom(room.roomId, 202, { accept: true, deviceId: 'otherdevice99' }, db);
  for (let i = 0; i < 5; i += 1) {
    submitFriendRoomStep(room.roomId, 101, { questionIndex: i, choice: 0 });
    submitFriendRoomStep(room.roomId, 202, { questionIndex: i, choice: 3 });
  }
  const res = await forfeitFriendRoom(room.roomId, 202, db);
  assert.equal(res.result.winner, 'challenger');
  assert.equal(res.result.challengerLpDelta, 20);
  assert.ok(res.result.challengerRewardMilk >= 8);
});

// ── Ghép ngẫu nhiên ─────────────────────────────────────────
function fakeIo() {
  const sent = [];
  return {
    sent,
    to: (target) => ({ emit: (ev, payload) => sent.push({ target, ev, payload }) }),
    emit: () => {},
  };
}

test('AB-14: Ghép ngẫu nhiên không ghép lại cùng cặp trong 10 phút', async () => {
  clearMatchmakingQueue();
  const io = fakeIo();
  enqueueForTest({ userId: 301 });
  enqueueForTest({ userId: 302 });
  const db = makeMockDb({
    pairRows: [{ challenger_id: 301, opponent_id: 302, rewarded_today: 1, rewarded_week: 1, last_at: nowSec() - 120 }],
  });
  await scanMatchmakingQueue(io, db);
  assert.equal(io.sent.filter((e) => e.ev === 'matchmaking:matched').length, 0);
  clearMatchmakingQueue();
});

test('AB-15: Ghép ngẫu nhiên không ghép 2 tài khoản cùng thiết bị, nhưng vẫn ghép người khác bình thường', async () => {
  clearMatchmakingQueue();
  const io = fakeIo();
  enqueueForTest({ userId: 401, deviceId: 'device-shared-1' });
  enqueueForTest({ userId: 402, deviceId: 'device-shared-1' });
  await scanMatchmakingQueue(io, makeMockDb());
  assert.equal(io.sent.filter((e) => e.ev === 'matchmaking:matched').length, 0);
  clearMatchmakingQueue();

  const io2 = fakeIo();
  enqueueForTest({ userId: 403, deviceId: 'device-aaaa-1' });
  enqueueForTest({ userId: 404, deviceId: 'device-bbbb-2' });
  await scanMatchmakingQueue(io2, makeMockDb());
  assert.equal(io2.sent.filter((e) => e.ev === 'matchmaking:matched').length, 2);
  clearMatchmakingQueue();
});

test('AB-16: loadPairStatsForUsers gộp 2 chiều A→B và B→A', async () => {
  const db = makeMockDb({
    pairRows: [
      { challenger_id: 1, opponent_id: 2, rewarded_today: 1, rewarded_week: 2, last_at: 100 },
      { challenger_id: 2, opponent_id: 1, rewarded_today: 1, rewarded_week: 3, last_at: 200 },
    ],
  });
  const map = await loadPairStatsForUsers([1, 2], db);
  const s = getPairStatsFromMap(map, 2, 1);
  assert.deepEqual(s, { rewardedToday: 2, rewardedWeek: 5, lastMatchAtMs: 200000 });
});

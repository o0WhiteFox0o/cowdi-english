import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ARENA_SHOW_MATCHMAKING_UI } from '../../shared/feature-flags.js';
import {
  getOrInitChallengeBoard,
  refreshChallengeBoard,
  validateBoardSelection,
} from '../utils/arena-challenge-board.js';
import {
  startArenaMatch,
  answerArenaMatch,
  finishArenaMatch,
} from '../utils/arena-match-service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

function makePetData(speciesId = 'cowdi', evolution = 1, skills = { listening: 20, speaking: 20, reading: 20, writing: 20 }) {
  return JSON.stringify({
    activePetId: `${speciesId}_1`,
    collection: {
      [`${speciesId}_1`]: { speciesId, evolution, skills },
    },
  });
}

function createBoardFakeDb({
  users = [],
  friendships = [],
  matches = [],
  profiles = {},
} = {}) {
  const boards = new Map();
  const arenaMatches = [...matches];
  const arenaQuestions = [];
  const ledger = [];
  let nextMatchId = 100;
  let nextQId = 1;
  let lockChain = Promise.resolve();

  const makeConn = () => {
    let releaseLock = null;
    const runSql = async (sql, params = []) => {
      const q = sql.replace(/\s+/g, ' ').trim();

      if (/^CREATE TABLE IF NOT EXISTS/i.test(q) || /^SELECT COLUMN_NAME FROM information_schema/i.test(q) || /^SELECT INDEX_NAME FROM information_schema/i.test(q)) {
        return [[{ COLUMN_NAME: 'ok', INDEX_NAME: 'ok' }]];
      }

      if (/^SELECT \* FROM arena_profiles WHERE user_id = \?/i.test(q) || /^SELECT tickets, lp, tier FROM arena_profiles WHERE user_id = \?/i.test(q)) {
        const uid = Number(params[0]);
        const p = profiles[uid] || {
          user_id: uid,
          tickets: 5,
          lp: 200,
          tier: 'silver',
          wins_this_week: 0,
          claimed_weekly_chests: '[]',
          last_ticket_refill: '2026-12-04',
          last_weekly_reset: '2026-12-04',
          season_id: 'season_1',
        };
        profiles[uid] = p;
        return [[{ ...p }]];
      }

      if (/^UPDATE arena_profiles SET tickets = tickets - 1/i.test(q)) {
        const uid = Number(params[0]);
        if (!profiles[uid] || profiles[uid].tickets <= 0) return [{ affectedRows: 0 }];
        profiles[uid].tickets -= 1;
        return [{ affectedRows: 1 }];
      }

      if (/^UPDATE arena_profiles SET lp = GREATEST/i.test(q)) {
        const [lpDelta, newTier, winInc, uid] = params;
        const p = profiles[Number(uid)];
        p.lp = Math.max(0, p.lp + Number(lpDelta));
        p.tier = newTier;
        p.wins_this_week = (p.wins_this_week || 0) + Number(winInc);
        return [{ affectedRows: 1 }];
      }

      if (/^UPDATE arena_profiles SET/i.test(q)) {
        return [{ affectedRows: 1 }];
      }

      if (/^SELECT pet_data FROM user_progress WHERE user_id = \?/i.test(q)) {
        const u = users.find((x) => Number(x.id) === Number(params[0]));
        return [[{ pet_data: u?.pet_data || makePetData() }]];
      }

      if (/^SELECT IF\(user_low = \?, user_high, user_low\) AS other_id, status FROM friendships/i.test(q)) {
        const uid = Number(params[0]);
        const rows = friendships
          .filter((f) => f.user_low === uid || f.user_high === uid)
          .map((f) => ({ other_id: f.user_low === uid ? f.user_high : f.user_low, status: f.status }));
        return [rows];
      }

      if (/^SELECT IF\(challenger_id = \?, opponent_id, challenger_id\) AS other_id, COUNT\(\*\) AS total FROM arena_matches/i.test(q)) {
        const uid = Number(params[0]);
        const dayStart = Number(params[3] || 0);
        const counts = new Map();
        for (const m of arenaMatches) {
          if (m.opponent_id == null || !m.has_ticket || m.status === 'abandoned') continue;
          if ((m.created_at_sec ?? Math.floor(Date.now() / 1000)) < dayStart) continue;
          if (Number(m.challenger_id) === uid) {
            counts.set(Number(m.opponent_id), (counts.get(Number(m.opponent_id)) || 0) + 1);
          } else if (Number(m.opponent_id) === uid) {
            counts.set(Number(m.challenger_id), (counts.get(Number(m.challenger_id)) || 0) + 1);
          }
        }
        return [[...counts.entries()].map(([other_id, total]) => ({ other_id, total }))];
      }

      if (/^SELECT COUNT\(\*\) AS total FROM arena_matches/i.test(q)) {
        const uid = Number(params[0]);
        const oid = Number(params[1]);
        const total = arenaMatches.filter(
          (m) => m.has_ticket && m.status !== 'abandoned' &&
            ((Number(m.challenger_id) === uid && Number(m.opponent_id) === oid) ||
              (Number(m.challenger_id) === oid && Number(m.opponent_id) === uid))
        ).length;
        return [[{ total }]];
      }

      if (/^SELECT u\.id AS user_id, u\.nickname/i.test(q)) {
        const excludeUid = Number(params[0]);
        const rows = users
          .filter((u) => Number(u.id) !== excludeUid && u.pet_data != null)
          .map((u) => ({
            user_id: u.id,
            nickname: u.nickname ?? null,
            progress_nickname: u.progress_nickname ?? null,
            pet_data: u.pet_data,
            lp: profiles[u.id]?.lp ?? u.lp ?? 200,
            tier: profiles[u.id]?.tier ?? u.tier ?? 'silver',
          }));
        return [rows];
      }

      if (/^SELECT user_id, refresh_date, refresh_count, refresh_refill_at, slots_json(?:, needs_refresh)? FROM arena_challenge_boards WHERE user_id = \?/i.test(q) ||
          /^SELECT refresh_date, slots_json, needs_refresh FROM arena_challenge_boards WHERE user_id = \?/i.test(q)) {
        const uid = Number(params[0]);
        const row = boards.get(uid);
        return [row ? [{ ...row }] : []];
      }

      if (/^INSERT IGNORE INTO arena_challenge_boards/i.test(q)) {
        const [uid, refresh_date] = params;
        if (!boards.has(Number(uid))) {
          boards.set(Number(uid), {
            user_id: Number(uid),
            refresh_date,
            refresh_count: 0,
            refresh_refill_at: null,
            slots_json: '[]',
            needs_refresh: 0,
          });
        }
        return [{ affectedRows: 1 }];
      }

      if (/^INSERT INTO arena_challenge_boards/i.test(q)) {
        const [uid, refresh_date, refresh_count, refresh_refill_at, slots_json] = params;
        boards.set(Number(uid), {
          user_id: Number(uid),
          refresh_date,
          refresh_count: Number(refresh_count),
          refresh_refill_at: refresh_refill_at != null ? Number(refresh_refill_at) : null,
          slots_json,
          needs_refresh: 0,
        });
        return [{ affectedRows: 1 }];
      }

      if (/^UPDATE arena_challenge_boards SET refresh_date = \?, refresh_count = \?, refresh_refill_at = \?, slots_json = \?, needs_refresh = 0 WHERE user_id = \?/i.test(q)) {
        const [refresh_date, refresh_count, refresh_refill_at, slots_json, uid] = params;
        boards.set(Number(uid), {
          user_id: Number(uid),
          refresh_date,
          refresh_count: Number(refresh_count),
          refresh_refill_at: refresh_refill_at != null ? Number(refresh_refill_at) : null,
          slots_json,
          needs_refresh: 0,
        });
        return [{ affectedRows: 1 }];
      }

      if (/^UPDATE arena_challenge_boards SET refresh_count = \?, refresh_refill_at = \? WHERE user_id = \?/i.test(q)) {
        const [refresh_count, refresh_refill_at, uid] = params;
        const row = boards.get(Number(uid));
        if (row) {
          row.refresh_count = Number(refresh_count);
          row.refresh_refill_at = refresh_refill_at != null ? Number(refresh_refill_at) : null;
        }
        return [{ affectedRows: row ? 1 : 0 }];
      }

      if (/^UPDATE arena_challenge_boards SET needs_refresh = 1 WHERE user_id = \?/i.test(q)) {
        const row = boards.get(Number(params[0]));
        if (row) row.needs_refresh = 1;
        return [{ affectedRows: row ? 1 : 0 }];
      }

      if (/^SELECT \* FROM arena_matches WHERE challenger_id = \? AND client_request_id = \?/i.test(q)) {
        const found = arenaMatches.find((m) => Number(m.challenger_id) === Number(params[0]) && m.client_request_id === params[1]);
        return [found ? [{ ...found }] : []];
      }

      if (/^SELECT \* FROM arena_matches WHERE id = \?/i.test(q)) {
        const found = arenaMatches.find((m) => Number(m.id) === Number(params[0]));
        return [found ? [{ ...found }] : []];
      }

      if (/^INSERT INTO arena_matches/i.test(q)) {
        const id = nextMatchId++;
        const m = {
          id,
          challenger_id: params[0],
          opponent_id: params[1],
          is_bot: params[2],
          has_ticket: params[3],
          winner: 'pending',
          challenger_score: 0,
          opponent_score: 0,
          challenger_lp_delta: 0,
          opponent_lp_delta: 0,
          reward_milk: 0,
          season_id: params[4],
          mode: params[5],
          status: 'pending',
          deadline_at: params[6],
          challenger_pet_json: params[7],
          opponent_pet_json: params[8],
          bot_answers_json: params[9],
          friend_room_id: params[10],
          client_request_id: params[11],
          is_digital_twin: params[12],
          opponent_display_name: params[13],
          boss_tier: params[14],
          created_at_sec: Math.floor(Date.now() / 1000),
        };
        arenaMatches.push(m);
        return [{ insertId: id, affectedRows: 1 }];
      }

      if (/^UPDATE arena_matches SET status = \?/i.test(q)) {
        const mId = Number(params[params.length - 1]);
        const m = arenaMatches.find((x) => Number(x.id) === mId);
        if (m) {
          m.status = params[0];
          m.winner = params[1];
          m.challenger_score = params[2];
          m.opponent_score = params[3];
          m.challenger_lp_delta = params[4];
          m.opponent_lp_delta = params[5];
          m.reward_milk = params[6];
          m.boss_tier = params[7];
          m.boss_damage_pct = params[8];
          m.battle_log = params[9];
        }
        return [{ affectedRows: m ? 1 : 0 }];
      }

      if (/^INSERT INTO arena_match_questions/i.test(q)) {
        for (let i = 0; i < params.length; i += 6) {
          arenaQuestions.push({
            id: nextQId++,
            match_id: params[i],
            question_index: params[i + 1],
            question_json: params[i + 2],
            correct_index: params[i + 3],
            category: params[i + 4],
            served_at_ms: params[i + 5],
            user_choice: null,
            is_correct: null,
            answered_at_ms: null,
            time_ms: null,
          });
        }
        return [{ affectedRows: params.length / 6 }];
      }

      if (/^SELECT \* FROM arena_match_questions WHERE match_id = \?/i.test(q)) {
        return [arenaQuestions.filter((r) => Number(r.match_id) === Number(params[0])).sort((a, b) => a.question_index - b.question_index)];
      }

      if (/^UPDATE arena_match_questions SET user_choice = \?/i.test(q)) {
        const [choice, isCorrect, answeredMs, timeMs, qid] = params;
        const row = arenaQuestions.find((r) => r.id === qid);
        if (row) {
          row.user_choice = choice;
          row.is_correct = isCorrect;
          row.answered_at_ms = answeredMs;
          row.time_ms = timeMs;
        }
        return [{ affectedRows: row ? 1 : 0 }];
      }

      if (/^UPDATE arena_match_questions SET served_at_ms = \?/i.test(q)) {
        const [servedMs, qid] = params;
        const row = arenaQuestions.find((r) => r.id === qid);
        if (row) row.served_at_ms = servedMs;
        return [{ affectedRows: row ? 1 : 0 }];
      }

      if (/^INSERT IGNORE INTO wallet_ledger/i.test(q)) {
        const [uid, amount, refId] = params.length === 3 ? params : [params[0], params[2], params[4]];
        const currency = q.includes("'milk'") ? 'milk' : (q.includes("'arena_ticket'") ? 'arena_ticket' : 'stone_shard');
        const reason = q.includes("'arena_match_start'") ? 'arena_match_start' : 'arena_match';
        const dup = ledger.some((l) => l.user_id === uid && l.currency === currency && l.reason === reason && l.ref_id === refId);
        if (dup) return [{ affectedRows: 0 }];
        ledger.push({ user_id: uid, currency, amount, reason, ref_id: refId });
        return [{ affectedRows: 1 }];
      }

      if (/^INSERT INTO user_progress \(user_id, total_xp/i.test(q)) {
        return [{ affectedRows: 1 }];
      }

      if (/^SELECT total_xp FROM user_progress/i.test(q)) {
        const total = ledger.filter((l) => l.user_id === Number(params[0]) && l.currency === 'milk' && l.amount > 0).reduce((s, l) => s + l.amount, 100);
        return [[{ total_xp: total }]];
      }

      if (/^SELECT currency,/i.test(q)) {
        return [[]];
      }

      return [[]];
    };

    return {
      execute: runSql,
      async beginTransaction() {
        const prev = lockChain;
        let nextRes;
        lockChain = new Promise((r) => { nextRes = r; });
        releaseLock = nextRes;
        await prev;
      },
      async commit() {
        if (releaseLock) { const r = releaseLock; releaseLock = null; r(); }
      },
      async rollback() {
        if (releaseLock) { const r = releaseLock; releaseLock = null; r(); }
      },
      release() {
        if (releaseLock) { const r = releaseLock; releaseLock = null; r(); }
      },
    };
  };

  const baseConn = makeConn();
  return {
    boards,
    profiles,
    arenaMatches,
    ledger,
    execute: baseConn.execute,
    async getConnection() {
      return makeConn();
    },
  };
}

function sampleUsers(count = 8) {
  const list = [
    { id: 1, nickname: 'Người Chơi Chính', display_name: 'Google Real Self', email: 'me@secret.vn', pet_data: makePetData('cowdi', 1), lp: 200, tier: 'silver' },
  ];
  const species = ['foxie', 'leafy', 'pingu', 'leo', 'storm', 'shadow', 'draco', 'flippy', 'prisma'];
  for (let i = 2; i <= count + 1; i++) {
    list.push({
      id: i,
      nickname: `Biệt Danh ${i}`,
      display_name: `Nguyen Van Google Secret ${i}`,
      email: `user${i}@secret.vn`,
      google_sub: `sub_secret_${i}`,
      pet_data: makePetData(species[(i - 2) % species.length], 1),
      lp: 180 + (i * 15),
      tier: 'silver',
    });
  }
  return list;
}

test('TC-CB-00: Tuỳ chọn SOURCE = digital_twin_ai chỉ sinh 3 Bản sao số AI (không lấy người chơi thật từ CSDL)', async () => {
  const db = createBoardFakeDb({
    users: sampleUsers(8),
  });
  const b1 = await getOrInitChallengeBoard(1, { source: 'digital_twin_ai' }, db);
  assert.equal(b1.slots.length, 3);
  assert.equal(b1.refreshesRemaining, 5);
  assert.ok(b1.slots.every((s) => s.opponentId === null && s.isAiFiller === true && s.displayName.startsWith('Bản sao số · ')));
  assert.equal(new Set(b1.slots.map((s) => s.displayName)).size, 3);
  // Tuyệt đối không chứa bất kỳ tên người dùng nào trong CSDL
  const raw = JSON.stringify(b1);
  assert.ok(!raw.includes('Biệt Danh'));
  assert.ok(!raw.includes('Google Secret'));

  // F5 giữ nguyên đúng 3 Bản sao số cũ
  const b2 = await getOrInitChallengeBoard(1, { source: 'digital_twin_ai' }, db);
  assert.deepEqual(b2.slots.map((s) => s.displayName), b1.slots.map((s) => s.displayName));

  // Làm mới đổi sang 3 Bản sao số khác
  const b3 = await refreshChallengeBoard(1, { source: 'digital_twin_ai' }, db);
  assert.equal(b3.refreshesRemaining, 4);
  const oldNames = new Set(b1.slots.map((s) => s.displayName));
  assert.equal(b3.slots.filter((s) => oldNames.has(s.displayName)).length, 0);
});

test('TC-CB-01 & TC-CB-02 & TC-CB-08: Khởi tạo 3 đối thủ phân biệt (mode database), loại chính mình/blocked, F5 không đổi, không rò PII', async () => {
  const db = createBoardFakeDb({
    users: sampleUsers(8),
    friendships: [
      { user_low: 1, user_high: 2, status: 'blocked' },
      { user_low: 1, user_high: 3, status: 'accepted' },
    ],
  });

  const b1 = await getOrInitChallengeBoard(1, { source: 'database' }, db);
  assert.equal(b1.slots.length, 3);
  assert.equal(b1.refreshesRemaining, 5);

  const ids1 = b1.slots.map((s) => s.opponentId);
  assert.equal(new Set(ids1).size, 3);
  assert.ok(!ids1.includes(1), 'Không có chính mình');
  assert.ok(!ids1.includes(2), 'Không có người bị chặn');

  // TC-CB-02: F5 gọi lại nhiều lần phải trả đúng 3 người cũ
  const b2 = await getOrInitChallengeBoard(1, { source: 'database' }, db);
  assert.deepEqual(b2.slots.map((s) => s.opponentId), ids1);
  assert.equal(b2.refreshesRemaining, 5);

  // TC-CB-08: Không rò PII (display_name Google, email, google_sub, wallet)
  const raw = JSON.stringify(b1);
  assert.ok(!raw.includes('Google Secret'));
  assert.ok(!raw.includes('@secret.vn'));
  assert.ok(!raw.includes('sub_secret_'));
});

test('TC-CB-03 & TC-CB-04 & TC-CB-05 & TC-CB-06: Làm mới 5 lượt/ngày, chặn lượt 6, khoá song song FOR UPDATE & reset 00:00 VN', async () => {
  const day1 = new Date('2026-12-04T05:00:00Z').getTime(); // 12:00 VN ngày 04/12
  const day2 = new Date('2026-12-04T17:05:00Z').getTime(); // 00:05 VN ngày 05/12
  const db = createBoardFakeDb({ users: sampleUsers(9) });

  const init = await getOrInitChallengeBoard(1, { nowMs: day1, source: 'database' }, db);
  let prevIds = init.slots.map((s) => s.opponentId);

  // 4 lần đầu: 5 -> 1
  for (let i = 1; i <= 4; i++) {
    const r = await refreshChallengeBoard(1, { nowMs: day1, source: 'database' }, db);
    assert.equal(r.refreshesRemaining, 5 - i);
    const curIds = r.slots.map((s) => s.opponentId);
    assert.equal(curIds.filter((id) => prevIds.includes(id)).length, 0, 'Tránh trùng 3 người bảng trước khi còn đủ ứng viên');
    prevIds = curIds;
  }

  // TC-CB-05: 2 request song song ở lượt cuối (lượt thứ 5) -> chỉ đúng 1 cái thành công
  const [resA, resB] = await Promise.allSettled([
    refreshChallengeBoard(1, { nowMs: day1, source: 'database' }, db),
    refreshChallengeBoard(1, { nowMs: day1, source: 'database' }, db),
  ]);
  const fulfilled = [resA, resB].filter((r) => r.status === 'fulfilled');
  const rejected = [resA, resB].filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(fulfilled[0].value.refreshesRemaining, 0);
  assert.equal(rejected[0].reason.code, 'daily_refresh_limit');

  // TC-CB-04: Lần thứ 6 chắc chắn bị từ chối 400 daily_refresh_limit
  await assert.rejects(
    () => refreshChallengeBoard(1, { nowMs: day1, source: 'database' }, db),
    (err) => err.status === 400 && err.code === 'daily_refresh_limit' && err.nextRefillInSec > 0
  );

  // Hồi dần sau 30 phút -> tự hồi +1 lượt (từ 0/5 -> 1/5)
  const after30m = day1 + 30 * 60 * 1000;
  const regen1 = await getOrInitChallengeBoard(1, { nowMs: after30m, source: 'database' }, db);
  assert.equal(regen1.refreshesRemaining, 1);
  assert.equal(regen1.refreshCount, 4);
  const usedAfterRegen = await refreshChallengeBoard(1, { nowMs: after30m, source: 'database' }, db);
  assert.equal(usedAfterRegen.refreshesRemaining, 0);

  // TC-CB-06: Sau 150+ phút (hoặc sang ngày hôm sau) -> tự hồi đủ 5/5
  const nextDay = await getOrInitChallengeBoard(1, { nowMs: day2, source: 'database' }, db);
  assert.equal(nextDay.refreshesRemaining, 5);
  assert.equal(nextDay.refreshCount, 0);
});

test('TC-CB-07: CSDL ít hơn 3 người hợp lệ -> tự bù AI filler đủ 3 thẻ', async () => {
  const db = createBoardFakeDb({
    users: [
      { id: 1, nickname: 'Tôi', pet_data: makePetData('cowdi', 1), lp: 100, tier: 'bronze' },
      { id: 2, nickname: 'Bạn Duy Nhất', pet_data: makePetData('foxie', 1), lp: 120, tier: 'bronze' },
    ],
  });

  const board = await getOrInitChallengeBoard(1, { source: 'database' }, db);
  assert.equal(board.slots.length, 3);
  const aiSlots = board.slots.filter((s) => s.isAiFiller);
  assert.equal(aiSlots.length, 2);
  assert.equal(board.slots.filter((s) => !s.isAiFiller).length, 1);
});

test('TC-CB-09 & TC-CB-10 & TC-CB-11: Chống IDOR ngoài bảng, chốt thưởng & tự làm mới miễn phí, chặn đối thủ đủ 2/2 trận/ngày', async () => {
  const db = createBoardFakeDb({
    users: sampleUsers(6),
    matches: [
      // User 6 đã đủ 2 trận có thưởng hôm nay với User 1
      { id: 1, challenger_id: 1, opponent_id: 6, has_ticket: 1, status: 'finished' },
      { id: 2, challenger_id: 6, opponent_id: 1, has_ticket: 1, status: 'finished' },
    ],
  });

  const board = await getOrInitChallengeBoard(1, { source: 'database' }, db);
  // TC-CB-11: User 6 phải bị loại khỏi bảng
  assert.ok(!board.slots.some((s) => s.opponentId === 6));

  // TC-CB-09: Cố gọi startArenaMatch với opponentId ngoài bảng (user 999) -> 403 invalid_board_opponent, không trừ vé
  const ticketsBefore = db.profiles[1].tickets;
  await assert.rejects(
    () => startArenaMatch(1, { mode: 'challenge_board', slotIndex: 0, opponentId: 999, enforceTickets: true }, db),
    (err) => err.status === 403 && err.code === 'invalid_board_opponent'
  );
  assert.equal(db.profiles[1].tickets, ticketsBefore);

  // TC-CB-10: Đấu đúng slot 0 trên bảng -> trừ 1 vé, trả lời, chốt thưởng & đánh dấu needs_refresh = 1
  const slot0 = board.slots[0];
  const started = await startArenaMatch(1, {
    mode: 'challenge_board',
    slotIndex: slot0.slotIndex,
    opponentId: slot0.opponentId,
    enforceTickets: true,
  }, db);
  assert.equal(started.mode, 'challenge_board');
  assert.equal(db.profiles[1].tickets, ticketsBefore - 1);

  await answerArenaMatch(1, started.matchId, { questionIndex: 0, choice: 0 }, db);
  const finished = await finishArenaMatch(1, started.matchId, db);
  assert.equal(finished.mode, 'challenge_board');
  assert.equal(finished.hasTicket, true);
  assert.equal(db.boards.get(1).needs_refresh, 1);

  // Lần tải lại bảng tiếp theo tự đổi bảng miễn phí và KHÔNG trừ vào 5 lượt/ngày
  const afterBoard = await getOrInitChallengeBoard(1, {}, db);
  assert.equal(afterBoard.refreshesRemaining, 5);
  assert.equal(db.boards.get(1).needs_refresh, 0);
});

test('TC-CB-12: Cờ ẩn Ghép cặp UI = false và DuelPage có Đấu Bản sao số + nút Làm mới (X/5)', () => {
  assert.equal(ARENA_SHOW_MATCHMAKING_UI, false);
  const duelSrc = fs.readFileSync(path.join(repoRoot, 'src/features/duel/DuelPage.jsx'), 'utf8');
  assert.ok(duelSrc.includes('ARENA_SHOW_MATCHMAKING_UI'));
  assert.ok(duelSrc.includes('Đấu Bản sao số'));
  assert.ok(duelSrc.includes('/api/arena/challenge-board/refresh'));
  assert.ok(duelSrc.includes('/api/arena/boss/status'));
});

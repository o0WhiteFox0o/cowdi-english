// ============================================================
// Cowdi English — Tests AT-12 & AT-11: Đấu Bản sao số bạn bè (Friend Digital Twin)
// Kiểm thử: Fallback Tầng 1/2, chống IDOR, giữ chỉ số thật, thưởng 50%,
// khôi phục idempotent, hạn mức 2 trận/ngày 2 chiều và rà lộ PII.
// ============================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  findFriendDigitalTwinOpponent,
  findGhostBotOpponent,
  loadFriendDigitalTwin,
} from '../utils/arena-manager.js';
import {
  startArenaMatch,
  answerArenaMatch,
  finishArenaMatch,
} from '../utils/arena-match-service.js';
import { loadPairStatsForUsers, vnDayStartSec } from '../utils/arena-anti-abuse.js';
import arenaRouter from '../routes/arena.js';

function createTwinMockDb(seed = {}) {
  const state = {
    users: new Map(seed.users || [
      [1, { id: 1, nickname: 'Minh', display_name: 'Nguyen Van Minh', email: 'minh@cowdi.vn', avatar_url: 'https://g.co/m.png' }],
      [2, { id: 2, nickname: 'An', display_name: 'Tran Thi An', email: 'an@cowdi.vn', avatar_url: 'https://g.co/a.png' }],
      [3, { id: 3, nickname: 'Linh', display_name: 'Le Linh', email: 'linh@cowdi.vn', avatar_url: 'https://g.co/l.png' }],
      [4, { id: 4, nickname: 'Stranger', display_name: 'Nguoi La', email: 'stranger@cowdi.vn', avatar_url: 'https://g.co/s.png' }],
    ]),
    friendships: [...(seed.friendships || [
      { user_low: 1, user_high: 2, status: 'accepted' },
      { user_low: 1, user_high: 3, status: 'blocked' },
    ])],
    progress: new Map(seed.progress || [
      [1, {
        user_id: 1,
        nickname: 'Minh',
        total_xp: 500,
        pet_data: JSON.stringify({
          activePetId: 'cowdi_1',
          collection: {
            cowdi_1: {
              instanceId: 'cowdi_1',
              speciesId: 'cowdi',
              evolution: 0,
              skills: { listening: 10, speaking: 10, reading: 10, writing: 10 },
            },
          },
        }),
      }],
      [2, {
        user_id: 2,
        nickname: 'An',
        total_xp: 900,
        pet_data: JSON.stringify({
          activePetId: 'foxie_1',
          collection: {
            foxie_1: {
              instanceId: 'foxie_1',
              speciesId: 'foxie',
              evolution: 1,
              skills: { listening: 25, speaking: 40, reading: 20, writing: 15 },
            },
          },
        }),
      }],
      [3, {
        user_id: 3,
        nickname: 'Linh',
        total_xp: 800,
        pet_data: JSON.stringify({
          activePetId: 'leo_1',
          collection: {
            leo_1: {
              instanceId: 'leo_1',
              speciesId: 'leo',
              evolution: 1,
              skills: { listening: 20, speaking: 20, reading: 20, writing: 20 },
            },
          },
        }),
      }],
      [4, {
        user_id: 4,
        nickname: 'Stranger',
        total_xp: 800,
        pet_data: JSON.stringify({
          activePetId: 'bamboo_1',
          collection: {
            bamboo_1: {
              instanceId: 'bamboo_1',
              speciesId: 'bamboo',
              evolution: 1,
              skills: { listening: 30, speaking: 30, reading: 30, writing: 30 },
            },
          },
        }),
      }],
    ]),
    profiles: new Map(seed.profiles || [
      [1, { user_id: 1, tickets: 5, lp: 200, tier: 'silver', wins_this_week: 0, claimed_weekly_chests: '[]', last_ticket_refill: '2026-12-03', last_weekly_reset: '2026-12-03', season_id: 'season_1' }],
      [2, { user_id: 2, tickets: 5, lp: 260, tier: 'silver', wins_this_week: 2, claimed_weekly_chests: '[]', last_ticket_refill: '2026-12-03', last_weekly_reset: '2026-12-03', season_id: 'season_1' }],
      [3, { user_id: 3, tickets: 5, lp: 210, tier: 'silver', wins_this_week: 1, claimed_weekly_chests: '[]', last_ticket_refill: '2026-12-03', last_weekly_reset: '2026-12-03', season_id: 'season_1' }],
      [4, { user_id: 4, tickets: 5, lp: 205, tier: 'silver', wins_this_week: 1, claimed_weekly_chests: '[]', last_ticket_refill: '2026-12-03', last_weekly_reset: '2026-12-03', season_id: 'season_1' }],
    ]),
    matches: [...(seed.matches || [])],
    questions: [...(seed.questions || [])],
    ledger: [...(seed.ledger || [])],
    nextMatchId: 500,
    nextQId: 5000,
    nextLedgerId: 1,
  };

  function countTodayPair(a, b, dayStartSec) {
    return state.matches.filter((m) => {
      const samePair = (Number(m.challenger_id) === a && Number(m.opponent_id) === b) ||
        (Number(m.challenger_id) === b && Number(m.opponent_id) === a);
      const sec = m.created_at_sec ?? Math.floor(Date.now() / 1000);
      return samePair && Number(m.has_ticket) === 1 && sec >= dayStartSec;
    }).length;
  }

  const exec = async (sql, params = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();

    if (/^SELECT status, requested_by, blocked_by, source, accepted_at FROM friendships WHERE user_low = \? AND user_high = \?/i.test(q)) {
      const [low, high] = params.map(Number);
      const row = state.friendships.find((f) => f.user_low === low && f.user_high === high);
      return [[row || null]];
    }

    // findFriendDigitalTwinOpponent
    if (/FROM friendships f JOIN users u ON u\.id = IF\(f\.user_low = \?, f\.user_high, f\.user_low\)/i.test(q)) {
      const uid = Number(params[0]);
      const userLp = Number(params[4]);
      const dayStart = Number(params[7]);
      const limit = Number(params[8]);
      const rows = [];
      for (const f of state.friendships) {
        if (f.status !== 'accepted') continue;
        if (f.user_low !== uid && f.user_high !== uid) continue;
        const fid = f.user_low === uid ? f.user_high : f.user_low;
        const u = state.users.get(fid);
        const ap = state.profiles.get(fid);
        const up = state.progress.get(fid);
        if (!u) continue;
        const lp = Number(ap?.lp || 0);
        if (Math.abs(lp - userLp) > 150) continue;
        if (countTodayPair(uid, fid, dayStart) >= limit) continue;
        rows.push({
          user_id: u.id,
          nickname: u.nickname,
          display_name: u.display_name,
          lp,
          tier: ap?.tier || 'bronze',
          progress_nickname: up?.nickname || null,
          pet_data: up?.pet_data || null,
        });
      }
      rows.sort((a, b) => Math.abs(a.lp - userLp) - Math.abs(b.lp - userLp));
      return [rows];
    }

    // findGhostBotOpponent (Tầng 2)
    if (/FROM arena_profiles ap JOIN users u ON u\.id = ap\.user_id/i.test(q)) {
      const uid = Number(params[0]);
      const userLp = Number(params[1]);
      const dayStart = Number(params[4]);
      const limit = Number(params[5]);
      const rows = [];
      for (const [fid, ap] of state.profiles.entries()) {
        if (fid === uid) continue;
        if (Math.abs(ap.lp - userLp) > 150) continue;
        if (countTodayPair(uid, fid, dayStart) >= limit) continue;
        const u = state.users.get(fid);
        const up = state.progress.get(fid);
        rows.push({
          user_id: fid,
          lp: ap.lp,
          tier: ap.tier,
          nickname: u?.nickname || null,
          display_name: u?.display_name || null,
          progress_nickname: up?.nickname || null,
          pet_data: up?.pet_data || null,
        });
      }
      rows.sort((a, b) => Math.abs(a.lp - userLp) - Math.abs(b.lp - userLp));
      return [rows];
    }

    // loadFriendDigitalTwin user lookup
    if (/FROM users u LEFT JOIN arena_profiles ap ON ap\.user_id = u\.id LEFT JOIN user_progress up ON up\.user_id = u\.id WHERE u\.id = \?/i.test(q)) {
      const fid = Number(params[0]);
      const u = state.users.get(fid);
      if (!u) return [[]];
      const ap = state.profiles.get(fid);
      const up = state.progress.get(fid);
      return [[{
        user_id: u.id,
        nickname: u.nickname,
        display_name: u.display_name,
        lp: ap?.lp || 0,
        tier: ap?.tier || 'bronze',
        progress_nickname: up?.nickname || null,
        pet_data: up?.pet_data || null,
      }]];
    }

    // getRewardedMatchesCountToday
    if (/SELECT COUNT\(\*\) AS total FROM arena_matches WHERE \(\(challenger_id = \? AND opponent_id = \?\)/i.test(q)) {
      const a = Number(params[0]);
      const b = Number(params[1]);
      const dayStart = Number(params[4]);
      return [[{ total: countTodayPair(a, b, dayStart) }]];
    }

    if (/^SELECT pet_data FROM user_progress WHERE user_id = \?/i.test(q)) {
      const up = state.progress.get(Number(params[0]));
      return [[up ? { pet_data: up.pet_data } : undefined].filter(Boolean)];
    }

    if (/^SELECT \* FROM arena_profiles WHERE user_id = \?/i.test(q) || /^SELECT tickets, lp, tier FROM arena_profiles WHERE user_id = \?/i.test(q)) {
      const pr = state.profiles.get(Number(params[0]));
      return [[pr || null]];
    }

    if (/^SELECT \* FROM arena_matches WHERE challenger_id = \? AND client_request_id = \?/i.test(q)) {
      const [uid, reqId] = params;
      const m = state.matches.find((x) => Number(x.challenger_id) === Number(uid) && x.client_request_id === reqId);
      return [[m || null]];
    }

    if (/^SELECT \* FROM arena_matches WHERE id = \?/i.test(q)) {
      const m = state.matches.find((x) => x.id === Number(params[0]));
      return [[m || null]];
    }

    if (/^SELECT question_index, question_json, answered_at_ms FROM arena_match_questions/i.test(q)) {
      const rows = state.questions.filter((x) => x.match_id === Number(params[0])).sort((a, b) => a.question_index - b.question_index);
      return [rows];
    }

    if (/^SELECT \* FROM arena_match_questions WHERE match_id = \?/i.test(q)) {
      const rows = state.questions.filter((x) => x.match_id === Number(params[0])).sort((a, b) => a.question_index - b.question_index);
      return [rows];
    }

    if (/^UPDATE arena_profiles SET tickets = tickets - 1/i.test(q)) {
      const pr = state.profiles.get(Number(params[0]));
      if (pr && pr.tickets > 0) {
        pr.tickets -= 1;
        return [{ affectedRows: 1 }];
      }
      return [{ affectedRows: 0 }];
    }

    if (/^UPDATE arena_profiles SET lp = GREATEST\(0, lp \+ \?\), tier = \?, wins_this_week = wins_this_week \+ \? WHERE user_id = \?/i.test(q)) {
      const [lpDelta, tier, winInc, uid] = params;
      const pr = state.profiles.get(Number(uid));
      if (pr) {
        pr.lp = Math.max(0, pr.lp + Number(lpDelta));
        pr.tier = tier;
        pr.wins_this_week += Number(winInc);
      }
      return [{ affectedRows: 1 }];
    }

    if (/^INSERT INTO arena_matches/i.test(q)) {
      const id = state.nextMatchId++;
      state.matches.push({
        id,
        challenger_id: Number(params[0]),
        opponent_id: params[1] != null ? Number(params[1]) : null,
        is_bot: Number(params[2]),
        has_ticket: Number(params[3]),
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
        is_digital_twin: Number(params[12] || 0),
        opponent_display_name: params[13] || null,
        created_at_sec: Math.floor(Date.now() / 1000),
      });
      return [{ insertId: id }];
    }

    if (/^INSERT INTO arena_match_questions/i.test(q)) {
      for (let k = 0; k + 5 < params.length; k += 6) {
        state.questions.push({
          id: state.nextQId++,
          match_id: Number(params[k]),
          question_index: Number(params[k + 1]),
          question_json: params[k + 2],
          correct_index: Number(params[k + 3]),
          category: params[k + 4],
          served_at_ms: params[k + 5],
          answered_at_ms: null,
          user_choice: null,
          is_correct: null,
          time_ms: null,
        });
      }
      return [{ affectedRows: Math.floor(params.length / 6) }];
    }

    if (/^UPDATE arena_match_questions SET served_at_ms = \? WHERE id = \?/i.test(q)) {
      const [servedAtMs, id] = params;
      const qr = state.questions.find((x) => x.id === Number(id));
      if (qr) qr.served_at_ms = servedAtMs;
      return [{ affectedRows: 1 }];
    }

    if (/^UPDATE arena_match_questions SET user_choice/i.test(q)) {
      const [choice, ok, ansAt, tMs, id] = params;
      const qr = state.questions.find((x) => x.id === Number(id));
      if (qr) {
        qr.user_choice = choice;
        qr.is_correct = ok;
        qr.answered_at_ms = ansAt;
        qr.time_ms = tMs;
      }
      return [{ affectedRows: 1 }];
    }

    if (/^UPDATE arena_matches SET status = \?, winner = \?/i.test(q)) {
      const [status, winner, chScore, oppScore, chLp, oppLp, milk, log, id] = params;
      const m = state.matches.find((x) => x.id === Number(id));
      if (m) {
        m.status = status;
        m.winner = winner;
        m.challenger_score = chScore;
        m.opponent_score = oppScore;
        m.challenger_lp_delta = chLp;
        m.opponent_lp_delta = oppLp;
        m.reward_milk = milk;
        m.battle_log = log;
      }
      return [{ affectedRows: 1 }];
    }

    if (/^INSERT IGNORE INTO wallet_ledger/i.test(q)) {
      const [user_id, currency, amount, reason, ref_id] = params;
      const dup = state.ledger.find(
        (r) => r.user_id === Number(user_id) && r.currency === currency && r.reason === reason && r.ref_id === ref_id
      );
      if (dup) return [{ affectedRows: 0 }];
      state.ledger.push({ id: state.nextLedgerId++, user_id: Number(user_id), currency, amount: Number(amount), reason, ref_id });
      return [{ affectedRows: 1 }];
    }

    if (/^INSERT INTO user_progress \(user_id, total_xp, available_xp\)/i.test(q)) {
      const [uid, amt] = params;
      const up = state.progress.get(Number(uid));
      if (up) up.total_xp += Number(amt);
      return [{ affectedRows: 1 }];
    }

    if (/^SELECT currency, SUM\(/i.test(q)) {
      const uid = Number(params[0]);
      const sums = {};
      for (const r of state.ledger) {
        if (r.user_id !== uid) continue;
        sums[r.currency] = (sums[r.currency] || 0) + Number(r.amount);
      }
      return [Object.entries(sums).map(([currency, total]) => ({ currency, total }))];
    }

    if (/FROM arena_matches WHERE challenger_id IN/i.test(q)) {
      const dayStart = Number(params[0]);
      const grouped = new Map();
      for (const m of state.matches) {
        const key = `${m.challenger_id}:${m.opponent_id}`;
        const cur = grouped.get(key) || { challenger_id: m.challenger_id, opponent_id: m.opponent_id, rewarded_today: 0, rewarded_week: 0, last_at: 0 };
        const sec = m.created_at_sec ?? Math.floor(Date.now() / 1000);
        if (Number(m.has_ticket) === 1 && sec >= dayStart) cur.rewarded_today += 1;
        if (Number(m.is_bot) === 0 && Number(m.has_ticket) === 1) cur.rewarded_week += 1;
        if (Number(m.is_bot) === 0) cur.last_at = Math.max(cur.last_at, sec);
        grouped.set(key, cur);
      }
      return [Array.from(grouped.values())];
    }

    return [[]];
  };

  const conn = {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    execute: exec,
  };

  return {
    state,
    execute: exec,
    getConnection: async () => conn,
  };
}

test('AT-12.1: Fallback Ghép cặp ưu tiên Tầng 1 Bản sao số bạn bè (±1 cấp, ±150 LP, <2 trận/ngày) trước Ghost Bot', async () => {
  const db = createTwinMockDb();
  const opp = await findGhostBotOpponent(1, { speciesId: 'cowdi', evolution: 0 }, 200, db);
  assert.equal(opp.isBot, true);
  assert.equal(opp.isDigitalTwin, true);
  assert.equal(opp.opponentId, 2);
  assert.equal(opp.displayName, 'Bản sao số · An');
  assert.equal(opp.petSnapshot.speciesId, 'foxie');
  assert.equal(opp.petSnapshot.evolution, 1);

  // Nếu bạn An chênh > 150 LP -> Tầng 1 bỏ qua, fallback sang Tầng 2 (Ghost Bot người lạ #4)
  db.state.profiles.get(2).lp = 500;
  const fallback = await findGhostBotOpponent(1, { speciesId: 'cowdi', evolution: 0 }, 200, db);
  assert.equal(fallback.isDigitalTwin, false);
  assert.equal(fallback.isGhostBot, true);
  assert.equal(fallback.opponentId, 4);
  assert.equal(fallback.displayName, 'Stranger');
});

test('AT-12.2: Chặn IDOR khi gọi Bản sao số với người lạ, người bị chặn hoặc chính mình', async () => {
  const db = createTwinMockDb();
  await assert.rejects(
    () => startArenaMatch(1, { mode: 'friend_twin', friendId: 4 }, db),
    (err) => err.status === 403 && err.code === 'not_friends'
  );
  await assert.rejects(
    () => loadFriendDigitalTwin(1, 3, db), // blocked
    (err) => err.status === 403 && err.code === 'not_friends'
  );
  await assert.rejects(
    () => loadFriendDigitalTwin(1, 1, db), // self
    (err) => err.status === 400
  );
});

test('AT-12.3: Đấu Bản sao số trực tiếp giữ đúng chỉ số pet thật (không lọc chênh lệch), trừ 1 vé & thưởng 50% Máy', async () => {
  const db = createTwinMockDb();
  // Cho An lên C5 (evolution 4) và 1500 LP (chênh 4 cấp & 1300 LP) -> vẫn đấu được và giữ nguyên C5!
  db.state.profiles.get(2).lp = 1500;
  db.state.profiles.get(2).tier = 'diamond';
  db.state.progress.get(2).pet_data = JSON.stringify({
    activePetId: 'foxie_1',
    collection: {
      foxie_1: {
        instanceId: 'foxie_1',
        speciesId: 'foxie',
        evolution: 4,
        skills: { listening: 100, speaking: 120, reading: 90, writing: 80 },
      },
    },
  });

  const started = await startArenaMatch(1, {
    mode: 'friend_twin',
    friendId: 2,
    enforceTickets: true,
    clientRequestId: 'twin-req-1',
  }, db);

  assert.equal(started.mode, 'friend_twin');
  assert.equal(started.isBot, true);
  assert.equal(started.isDigitalTwin, true);
  assert.equal(started.hasTicket, true);
  assert.equal(started.opponent.displayName, 'Bản sao số · An');
  assert.equal(started.opponent.petSnapshot.speciesId, 'foxie');
  assert.equal(started.opponent.petSnapshot.evolution, 4);
  assert.equal(started.opponent.petSnapshot.skills.speaking, 120);
  assert.equal(db.state.profiles.get(1).tickets, 4); // đã trừ 1 vé

  // Khôi phục idempotent giữ nguyên tên 'Bản sao số · An' (không bị thành 'Đối thủ Cowdi')
  const retry = await startArenaMatch(1, {
    mode: 'friend_twin',
    friendId: 2,
    enforceTickets: true,
    clientRequestId: 'twin-req-1',
  }, db);
  assert.equal(retry.idempotent, true);
  assert.equal(retry.isDigitalTwin, true);
  assert.equal(retry.opponent.displayName, 'Bản sao số · An');
  assert.equal(db.state.profiles.get(1).tickets, 4); // không trừ lần 2

  // Chốt trận: ép bot trả lời sai hết và challenger trả lời đúng hết để kiểm tra thưởng 50% Máy
  const mRow = db.state.matches.find((m) => m.id === started.matchId);
  mRow.bot_answers_json = JSON.stringify(Array.from({ length: 10 }, () => ({ correct: false, timeMs: 4000 })));
  const qRows = db.state.questions.filter((q) => q.match_id === started.matchId).sort((a, b) => a.question_index - b.question_index);
  for (const q of qRows) {
    await answerArenaMatch(1, started.matchId, { questionIndex: q.question_index, choice: q.correct_index }, db);
  }
  const fin = await finishArenaMatch(1, started.matchId, db);
  assert.equal(fin.winner, 'challenger');
  assert.equal(fin.isDigitalTwin, true);
  assert.equal(fin.challengerLpDelta, 10); // 50% của +20
  assert.equal(fin.rewardMilk, 24); // 10*2 + 4 (bonus thắng Máy)
  assert.equal(db.state.profiles.get(1).wins_this_week, 1);
});

test('AT-12.4: Dùng chung hạn mức 2 trận có thưởng/ngày (2 chiều, gộp cả Bản sao số & Ghép cặp)', async () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const db = createTwinMockDb({
    matches: [
      { id: 1, challenger_id: 1, opponent_id: 2, is_bot: 1, has_ticket: 1, mode: 'friend_twin', created_at_sec: nowSec - 600 },
      { id: 2, challenger_id: 2, opponent_id: 1, is_bot: 0, has_ticket: 1, mode: 'friend', created_at_sec: nowSec - 300 },
    ],
  });

  // 1) Đấu Bản sao số trực tiếp bị chặn 409
  await assert.rejects(
    () => startArenaMatch(1, { mode: 'friend_twin', friendId: 2, enforceTickets: true }, db),
    (err) => err.status === 409 && err.code === 'daily_friend_limit'
  );

  // 2) Ghép cặp fallback Tầng 1 bỏ qua bạn #2 do đã đủ 2 trận/ngày
  const twin = await findFriendDigitalTwinOpponent(1, { speciesId: 'cowdi', evolution: 0 }, 200, db);
  assert.equal(twin, null);

  // 3) loadPairStatsForUsers cũng đếm đủ 2 trận hôm nay (gộp cả is_bot = 1)
  const map = await loadPairStatsForUsers([1, 2], db);
  assert.equal(map.get('1:2').rewardedToday, 2);
});

test('AT-11: Route /friend-twin/:friendId/preview tồn tại & không rò PII (email/avatar_url)', async () => {
  const layer = arenaRouter.stack.find(
    (l) => l.route?.path === '/friend-twin/:friendId/preview' && l.route?.methods?.get
  );
  assert.ok(layer, 'GET /friend-twin/:friendId/preview must be registered');

  const db = createTwinMockDb();
  db.state.profiles.get(2).lp = 700; // chênh 500 LP -> hasGapWarning = true
  const twin = await loadFriendDigitalTwin(1, 2, db);
  const serialized = JSON.stringify(twin);
  assert.ok(!serialized.includes('an@cowdi.vn'), 'Must not leak friend email');
  assert.ok(!serialized.includes('https://g.co/a.png'), 'Must not leak Google avatar_url');
  assert.ok(!serialized.includes('Tran Thi An'), 'Must prefer nickname over Google display_name');
  assert.equal(twin.friendName, 'An');
  assert.equal(twin.displayName, 'Bản sao số · An');
  assert.ok(vnDayStartSec() > 0);
});

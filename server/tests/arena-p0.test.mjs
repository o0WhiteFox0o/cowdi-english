// ============================================================
// Cowdi English — P0 Security & Server-Arbitration Tests
// Kiểm thử 10 kịch bản bắt buộc của Đợt P0 (EC-01..02, AM-08..12, DP-01..04, FR-01, MG-01/03, AR-01..02)
// ============================================================

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ARENA_CONFIG, BATTLE } from '../../shared/game-config.js';
import { ALL_LESSONS } from '../../src/data/lessons/index.js';
import { getWallet, grantMilkLedger } from '../utils/wallet.js';
import {
  startArenaMatch,
  answerArenaMatch,
  finishArenaMatch,
  cleanupExpiredArenaMatches,
} from '../utils/arena-match-service.js';
import { completeLessonOnServer } from '../utils/lesson-grader.js';
import { generateBotAnswers } from '../utils/arena-manager.js';
import arenaRouter from '../routes/arena.js';
import apiRouter from '../routes/api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function createInMemoryP0Db(seed = {}) {
  const state = {
    users: new Map(seed.users || [[1, { id: 1, display_name: 'Tester', email: 't@cowdi.vn' }]]),
    progress: new Map(seed.progress || [[1, {
      user_id: 1,
      total_xp: 500,
      available_xp: 500,
      completed_lessons: '[]',
      lesson_scores: '{}',
      checkpoint_scores: '{}',
      lesson_stars: '{}',
      lesson_star_paid: '{}',
      learner_group: 'intermediate',
      pet_data: JSON.stringify({
        activePetId: 'cowdi_1',
        collection: {
          cowdi_1: {
            instanceId: 'cowdi_1',
            speciesId: 'cowdi',
            evolution: 0, // Pet C1
            skills: { listening: 10, speaking: 10, reading: 10, writing: 10 },
          },
        },
      }),
    }]]),
    profiles: new Map(seed.profiles || [[1, {
      user_id: 1,
      tickets: 5,
      lp: 250,
      tier: 'silver',
      wins_this_week: 0,
      claimed_weekly_chests: '[]',
      last_ticket_refill: new Date().toISOString().slice(0, 10),
      last_weekly_reset: new Date().toISOString().slice(0, 10),
      season_id: 'season_1',
    }]]),
    ledger: [...(seed.ledger || [])],
    matches: [...(seed.matches || [])],
    questions: [...(seed.questions || [])],
    nextMatchId: 100,
    nextQId: 1000,
    nextLedgerId: 1,
  };

  const makeExec = () => async (sql, params = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();

    if (/^SELECT pet_data FROM user_progress WHERE user_id = \?/i.test(q)) {
      const p = state.progress.get(Number(params[0]));
      return [[p ? { pet_data: p.pet_data } : undefined].filter(Boolean)];
    }

    if (/^SELECT total_xp FROM user_progress WHERE user_id = \?/i.test(q)) {
      const p = state.progress.get(Number(params[0]));
      return [[{ total_xp: p?.total_xp || 0 }]];
    }

    if (/^SELECT completed_lessons, lesson_scores/i.test(q)) {
      const p = state.progress.get(Number(params[0]));
      return [[p || null]];
    }

    if (/^SELECT \* FROM arena_profiles WHERE user_id = \?/i.test(q) || /^SELECT tickets, lp, tier.*FROM arena_profiles WHERE user_id = \?/i.test(q)) {
      const pr = state.profiles.get(Number(params[0]));
      return [[pr || null]];
    }

    if (/^UPDATE arena_profiles SET tickets = tickets - 1 WHERE user_id = \? AND tickets > 0/i.test(q)) {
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

    if (/^SELECT currency, SUM\(/i.test(q)) {
      const uid = Number(params[0]);
      const sums = {};
      for (const r of state.ledger) {
        if (r.user_id !== uid) continue;
        const val = (r.currency === 'milk' && r.amount >= 0) ? 0 : r.amount;
        sums[r.currency] = (sums[r.currency] || 0) + val;
      }
      return [Object.entries(sums).map(([currency, total]) => ({ currency, total }))];
    }

    if (/^SELECT COALESCE\(SUM\(amount\), 0\) AS earned FROM wallet_ledger/i.test(q)) {
      const uid = Number(params[0]);
      const earned = state.ledger
        .filter((r) => r.user_id === uid && r.currency === 'milk' && r.reason === 'practice')
        .reduce((s, r) => s + r.amount, 0);
      return [[{ earned }]];
    }

    if (/^INSERT IGNORE INTO wallet_ledger/i.test(q)) {
      let user_id, currency, amount, reason, ref_id;
      if (q.includes("'milk', ?, ?, ?")) {
        [user_id, amount, reason, ref_id] = params;
        currency = 'milk';
      } else if (q.includes("'arena_ticket', -1, 'arena_match_start'")) {
        [user_id, ref_id] = params;
        currency = 'arena_ticket'; amount = -1; reason = 'arena_match_start';
      } else if (q.includes("'gem', 1, 'lesson_milestone'")) {
        [user_id, ref_id] = params;
        currency = 'gem'; amount = 1; reason = 'lesson_milestone';
      } else if (q.includes("'stone', 1, 'lesson_milestone'")) {
        [user_id, ref_id] = params;
        currency = 'stone'; amount = 1; reason = 'lesson_milestone';
      } else if (q.includes("'gem', ?, 'unit_complete'")) {
        [user_id, amount, ref_id] = params;
        currency = 'gem'; reason = 'unit_complete';
      } else if (q.includes("'gem', ?, 'unit_perfect'")) {
        [user_id, amount, ref_id] = params;
        currency = 'gem'; reason = 'unit_perfect';
      } else {
        return [{ affectedRows: 0 }];
      }
      const dup = state.ledger.some(
        (r) => r.user_id === Number(user_id) && r.currency === currency && r.reason === reason && r.ref_id === ref_id
      );
      if (dup) return [{ affectedRows: 0 }];
      state.ledger.push({
        id: state.nextLedgerId++,
        user_id: Number(user_id),
        currency,
        amount: Number(amount),
        reason,
        ref_id,
      });
      return [{ affectedRows: 1 }];
    }

    if (/^INSERT INTO user_progress \(user_id, total_xp, available_xp\)/i.test(q)) {
      const [uid, amt] = params;
      const p = state.progress.get(Number(uid));
      if (p) p.total_xp = (p.total_xp || 0) + Number(amt);
      return [{ affectedRows: 1 }];
    }

    if (/^INSERT INTO user_progress \(user_id, completed_lessons/i.test(q)) {
      const [uid, cl, ls, st, sp] = params;
      const p = state.progress.get(Number(uid));
      if (p) {
        p.completed_lessons = cl;
        p.lesson_scores = ls;
        p.lesson_stars = st;
        p.lesson_star_paid = sp;
      }
      return [{ affectedRows: 1 }];
    }

    if (/^INSERT INTO arena_matches/i.test(q)) {
      const id = state.nextMatchId++;
      state.matches.push({
        id,
        challenger_id: Number(params[0]),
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
      });
      return [{ insertId: id }];
    }

    if (/^INSERT INTO arena_match_questions/i.test(q)) {
      // INSERT nhiều dòng (6 tham số / dòng)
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

    if (/^SELECT \* FROM arena_matches WHERE id = \?/i.test(q)) {
      const m = state.matches.find((x) => x.id === Number(params[0]));
      return [[m || null]];
    }

    if (/^SELECT \* FROM arena_match_questions WHERE match_id = \?/i.test(q)) {
      const rows = state.questions
        .filter((x) => x.match_id === Number(params[0]))
        .sort((a, b) => a.question_index - b.question_index);
      return [rows];
    }

    if (/^UPDATE arena_match_questions SET user_choice = \?, is_correct = \?, answered_at_ms = \?, time_ms = \? WHERE id = \?/i.test(q)) {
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

    if (/^UPDATE arena_match_questions SET served_at_ms = \? WHERE id = \?/i.test(q)) {
      const qr = state.questions.find((x) => x.id === Number(params[1]));
      if (qr) qr.served_at_ms = params[0];
      return [{ affectedRows: 1 }];
    }

    if (/^UPDATE arena_matches SET status = \?, winner = \?/i.test(q)) {
      const [st, win, cs, os, clp, olp, rm, bl, id] = params;
      const m = state.matches.find((x) => x.id === Number(id));
      if (m) {
        m.status = st;
        m.winner = win;
        m.challenger_score = cs;
        m.opponent_score = os;
        m.challenger_lp_delta = clp;
        m.opponent_lp_delta = olp;
        m.reward_milk = rm;
        m.battle_log = bl;
      }
      return [{ affectedRows: 1 }];
    }

    if (/^SELECT id, challenger_id FROM arena_matches WHERE status = 'pending'/i.test(q)) {
      const now = Date.now();
      const expired = state.matches.filter(
        (m) => m.status === 'pending' && m.deadline_at && (new Date(m.deadline_at).getTime() + 60000 < now)
      );
      return [expired.map((m) => ({ id: m.id, challenger_id: m.challenger_id }))];
    }

    if (/^UPDATE arena_profiles SET tickets = tickets \+ \? WHERE user_id = \?/i.test(q)) {
      const [amt, uid] = params;
      const pr = state.profiles.get(Number(uid));
      if (pr) pr.tickets = Math.min(15, pr.tickets + Number(amt));
      return [{ affectedRows: 1 }];
    }

    return [[]];
  };

  const execute = makeExec();
  return {
    state,
    execute,
    getConnection: async () => ({
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {},
      execute,
    }),
  };
}

test('P0-T1: PUT /api/progress không còn nhận totalXP và không cấp Gem/Đá/Vé', () => {
  const apiSrc = fs.readFileSync(path.join(rootDir, 'server/routes/api.js'), 'utf8');
  const putBlock = apiSrc.slice(apiSrc.indexOf("router.put('/progress'"), apiSrc.indexOf("router.post('/lessons/:lessonId/complete'"));
  assert.ok(!putBlock.includes("'totalXP'"), 'totalXP must NOT be in PUT /progress whitelist');
  assert.ok(!putBlock.includes('grantLessonAndUnitRewards('), 'PUT /progress must NOT call grantLessonAndUnitRewards');
  assert.ok(!putBlock.includes('grantArenaTickets('), 'PUT /progress must NOT call grantArenaTickets');
});

test('P0-T2: POST /api/arena/submit kiểu cũ bị từ chối với 410 Gone', async () => {
  const layer = arenaRouter.stack.find((l) => l.route?.path === '/submit' && l.route?.methods?.post);
  assert.ok(layer, '/submit route must exist to return 410');
  const handler = layer.route.stack[layer.route.stack.length - 1].handle;
  let statusCode = 200;
  let body = null;
  await handler(
    { user: { id: 1 }, body: { quizData: [1, 2, 3, 4, 5], isBot: false } },
    { status(c) { statusCode = c; return this; }, json(b) { body = b; return this; } }
  );
  assert.equal(statusCode, 410);
  assert.ok(body?.error?.includes('410'));
});

test('P0-T3: /answer với choice sai nhưng tự gửi correct:true & timeMs nhỏ -> server vẫn chấm sai, timeMs theo server', async () => {
  const db = createInMemoryP0Db();
  const started = await startArenaMatch(1, { mode: 'ranked' }, db);
  assert.equal(started.question.correct, undefined, 'Client must NOT receive correct index');

  const qRow = db.state.questions.find((q) => q.match_id === started.matchId && q.question_index === 0);
  const wrongChoice = (qRow.correct_index + 1) % 4;

  // Giả lập client gửi kèm correct: true và timeMs: 50
  const ans = await answerArenaMatch(1, started.matchId, {
    questionIndex: 0,
    choice: wrongChoice,
    correct: true,
    timeMs: 50,
  }, db);

  assert.equal(ans.correct, false, 'Server must grade wrongChoice as false');
  assert.ok(ans.timeMs >= 200, 'Server must compute timeMs >= 200ms, ignoring client timeMs=50');
});

test('P0-T4: Start trận xếp hạng rồi bỏ dở -> vé trừ ngay; quá deadline + 60s job tự chốt thua & 0 thưởng', async () => {
  const db = createInMemoryP0Db();
  const ticketsBefore = db.state.profiles.get(1).tickets;
  const started = await startArenaMatch(1, { mode: 'ranked', enforceTickets: true }, db);
  assert.equal(db.state.profiles.get(1).tickets, ticketsBefore - 1, 'Ticket must be deducted on start');

  // Tua deadline về quá khứ > 60s
  const m = db.state.matches.find((x) => x.id === started.matchId);
  m.deadline_at = new Date(Date.now() - 120 * 1000);

  const settled = await cleanupExpiredArenaMatches(db);
  assert.equal(settled, 1);
  assert.equal(m.status, 'expired');
  assert.equal(m.winner, 'opponent');
  assert.equal(m.reward_milk, 0);
});

test('P0-T5: Gọi finish 2 lần -> thưởng đúng 1 lần; 2 trận -> trừ đúng 2 vé', async () => {
  const db = createInMemoryP0Db();
  const s1 = await startArenaMatch(1, { mode: 'ranked', enforceTickets: true }, db);
  const s2 = await startArenaMatch(1, { mode: 'ranked', enforceTickets: true }, db);
  assert.equal(db.state.profiles.get(1).tickets, 3, 'Two matches started -> 2 tickets deducted');

  const f1a = await finishArenaMatch(1, s1.matchId, db);
  const f1b = await finishArenaMatch(1, s1.matchId, db);
  assert.equal(f1b.alreadyFinished, true);

  const milkGrantsForM1 = db.state.ledger.filter((r) => r.reason === 'arena_match' && r.ref_id === `match:${s1.matchId}`);
  assert.ok(milkGrantsForM1.length <= 1, 'Reward must be granted at most once per matchId');
  await finishArenaMatch(1, s2.matchId, db);
  assert.equal(db.state.profiles.get(1).tickets, 3);
});

test('P0-T6: DuelPage dùng số máu server trả (không Math.random < 0.72, không isCorrect=true mặc định)', () => {
  const duelSrc = fs.readFileSync(path.join(rootDir, 'src/features/duel/DuelPage.jsx'), 'utf8');
  assert.ok(!duelSrc.includes('Math.random() < 0.72'), 'DuelPage must not simulate opponent with Math.random() < 0.72');
  assert.ok(!duelSrc.includes('hasKnownCorrectAnswer ? optionIdx === q.correct : true'), 'DuelPage must not default missing correct to true');
  assert.ok(duelSrc.includes('setMyHp(ansData.hp.me)'), 'DuelPage must set myHp from server /answer response');
  assert.ok(duelSrc.includes('setOpponentHp(ansData.hp.opp)'), 'DuelPage must set opponentHp from server /answer response');
});

test('P0-T7: Pet C1 (evolution=0) vào trận -> server giữ đúng evolution=0', async () => {
  const db = createInMemoryP0Db();
  const started = await startArenaMatch(1, { mode: 'ranked', petInstanceId: 'cowdi_1' }, db);
  assert.equal(started.myPetSnapshot.evolution, 0, 'Pet C1 must remain evolution=0');
});

test('P0-T8: Mini game (practice) qua trần 120 Sữa/ngày -> server ngừng cộng', async () => {
  const db = createInMemoryP0Db({
    ledger: [{ id: 1, user_id: 1, currency: 'milk', amount: 115, reason: 'practice', ref_id: 'practice:old' }],
  });
  const started = await startArenaMatch(1, { mode: 'practice' }, db);
  // Trả lời đúng 10 câu
  const qRows = db.state.questions.filter((q) => q.match_id === started.matchId);
  for (const q of qRows.sort((a, b) => a.question_index - b.question_index)) {
    const a = await answerArenaMatch(1, started.matchId, { questionIndex: q.question_index, choice: q.correct_index }, db);
    if (a.finished) break; // Luyện tập kết thúc khi một bên hết máu
  }
  const fin = await finishArenaMatch(1, started.matchId, db);
  assert.ok(fin.rewardMilk <= 5, `Expected <= 5 milk remaining under 120 cap, got ${fin.rewardMilk}`);
  assert.equal(fin.practiceDailyRemaining, 0);

  // Ván tiếp theo khi đã chạm trần 120 -> 0 Sữa
  const s2 = await startArenaMatch(1, { mode: 'practice' }, db);
  const fin2 = await finishArenaMatch(1, s2.matchId, db);
  assert.equal(fin2.rewardMilk, 0);
});

test('P0-T9: Học 2 bài mới qua completeLessonOnServer -> nhận Sữa + 1 Gem + vé; làm lại -> 1/3 Sữa, không thêm Gem/vé', async () => {
  const db = createInMemoryP0Db();
  const l1 = ALL_LESSONS.find((l) => l.id === 'greetings');
  const l2 = ALL_LESSONS.find((l) => l.id === 'family');
  const ans1 = (l1.quiz || []).map((q, i) => ({ questionIndex: i, choice: q.correct }));
  const ans2 = (l2.quiz || []).map((q, i) => ({ questionIndex: i, choice: q.correct }));

  const r1 = await completeLessonOnServer(1, 'greetings', { answers: ans1, kind: 'quiz' }, db);
  assert.equal(r1.ok, true);
  assert.equal(r1.passed, true);
  assert.ok(r1.milkEarned > 0);

  const r2 = await completeLessonOnServer(1, 'family', { answers: ans2, kind: 'quiz' }, db);
  assert.equal(r2.ok, true);
  assert.equal(r2.passed, true);
  assert.ok(r2.wallet.gem >= 1, '2 completed lessons must grant 1 Gem');

  const ticketsAfter2 = db.state.profiles.get(1).tickets;
  const gemAfter2 = r2.wallet.gem;

  // Làm lại bài 'greetings' -> không tăng Gem, không tăng vé, Sữa giảm còn 1/3
  const retry = await completeLessonOnServer(1, 'greetings', { answers: ans1, kind: 'quiz' }, db);
  assert.equal(retry.isFirst, false);
  assert.ok(retry.milkEarned < r1.milkEarned, 'Retry milk must be ~1/3 of first-time milk');
  assert.equal(retry.wallet.gem, gemAfter2);
  assert.equal(db.state.profiles.get(1).tickets, ticketsAfter2);
});

test('P0-T10: Migration P0 bảo toàn số dư Sữa cũ của người dùng & bot theo bậc (AR-02)', async () => {
  // User cũ có total_xp = 1000, từng tiêu 200, nhận invite 500 -> ví cũ = 1300
  const db = createInMemoryP0Db({
    progress: [[1, { user_id: 1, total_xp: 1000 }]],
    ledger: [
      { id: 1, user_id: 1, currency: 'milk', amount: -200, reason: 'evolve', ref_id: 'c1' },
      { id: 2, user_id: 1, currency: 'milk', amount: 500, reason: 'invite_welcome', ref_id: 'inv1' },
    ],
  });
  // Mô phỏng migration_p0: chèn dòng migration_p0 = total_xp_cũ (1000) + cộng phần invite_welcome (500) vào total_xp
  await grantMilkLedger(1, 1000, 'migration_p0', 'p0_baseline', db);
  db.state.progress.get(1).total_xp = 1500; // = SUM(positive milk: 500 + 1000)

  const wallet = await getWallet(1, db);
  assert.equal(wallet.milk, 1300, 'Milk balance after migration_p0 must equal pre-migration balance (1300)');

  // Kiểm tra BOT_ACCURACY_BY_TIER (AR-02)
  assert.equal(ARENA_CONFIG.BOT_ACCURACY_BY_TIER.bronze, 0.60);
  assert.equal(ARENA_CONFIG.BOT_ACCURACY_BY_TIER.master, 0.85);
  const botAns = generateBotAnswers(10, 'master');
  assert.equal(botAns.length, 10);
  assert.ok(botAns.every((a) => typeof a.correct === 'boolean' && a.timeMs >= 2500));
});

test('P0-T11: /answer câu chưa phát (nhảy cóc) -> 409 not_current_question; trả lời đúng thứ tự vẫn được', async () => {
  const db = createInMemoryP0Db();
  const started = await startArenaMatch(1, { mode: 'ranked' }, db);
  const qRows = db.state.questions.filter((q) => q.match_id === started.matchId);
  const q2 = qRows.find((q) => q.question_index === 2);

  await assert.rejects(
    () => answerArenaMatch(1, started.matchId, { questionIndex: 2, choice: q2.correct_index }, db),
    (err) => err.code === 'not_current_question' && err.status === 409,
  );

  const q0 = qRows.find((q) => q.question_index === 0);
  const ans0 = await answerArenaMatch(1, started.matchId, { questionIndex: 0, choice: q0.correct_index }, db);
  assert.equal(ans0.correct, true);
  // Gửi lại câu 0 (mạng chập) vẫn idempotent
  const again = await answerArenaMatch(1, started.matchId, { questionIndex: 0, choice: 3 }, db);
  assert.equal(again.correct, true);
});

test('P0-T12: Luyện tập bỏ trận không trả lời câu nào -> 0 Sữa', async () => {
  const db = createInMemoryP0Db();
  const started = await startArenaMatch(1, { mode: 'practice' }, db);
  const fin = await finishArenaMatch(1, started.matchId, db);
  assert.equal(fin.rewardMilk, 0);
});

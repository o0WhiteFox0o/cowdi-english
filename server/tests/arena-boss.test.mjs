import test from 'node:test';
import assert from 'node:assert/strict';

import { ARENA_CONFIG } from '../../shared/game-config.js';
import { simulateBattle } from '../../shared/battle-engine.js';
import {
  getDailyBossConfig,
  buildBossSnapshot,
  calculateBossMilestones,
  getBossDailyStatus,
  settleBossDailyReward,
} from '../utils/arena-boss.js';
import {
  startArenaMatch,
  answerArenaMatch,
  finishArenaMatch,
} from '../utils/arena-match-service.js';

function makePetData(speciesId = 'flippy', evolution = 4, skillVal = 120) {
  return JSON.stringify({
    activePetId: `${speciesId}_1`,
    collection: {
      [`${speciesId}_1`]: {
        speciesId,
        evolution,
        skills: { listening: skillVal, speaking: skillVal, reading: skillVal, writing: skillVal },
      },
    },
  });
}

function createBossFakeDb({ tickets = 0, petData = makePetData(), initialShards = 0 } = {}) {
  const bossDaily = new Map();
  const ledger = [];
  if (initialShards > 0) {
    ledger.push({ user_id: 1, currency: 'stone_shard', amount: initialShards, reason: 'seed', ref_id: 'init' });
  }
  const matches = [];
  const questions = [];
  let nextMatchId = 500;
  let nextQId = 1;

  const profile = {
    user_id: 1,
    tickets,
    lp: 300,
    tier: 'silver',
    wins_this_week: 2,
    claimed_weekly_chests: '[]',
    last_ticket_refill: '2026-12-04',
    last_weekly_reset: '2026-12-04',
    season_id: 'season_1',
  };

  const execute = async (sql, params = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();

    if (/^CREATE TABLE IF NOT EXISTS/i.test(q) || /^SELECT COLUMN_NAME/i.test(q) || /^SELECT INDEX_NAME/i.test(q)) {
      return [[{ COLUMN_NAME: 'ok', INDEX_NAME: 'ok' }]];
    }

    if (/^SELECT \* FROM arena_profiles WHERE user_id = \?/i.test(q)) {
      return [[{ ...profile }]];
    }
    if (/^UPDATE arena_profiles SET/i.test(q)) {
      return [{ affectedRows: 1 }];
    }
    if (/^SELECT pet_data FROM user_progress WHERE user_id = \?/i.test(q)) {
      return [[{ pet_data: petData }]];
    }

    if (/^INSERT IGNORE INTO arena_boss_daily/i.test(q)) {
      const [uid, bossDate, bossId] = params;
      const key = `${uid}:${bossDate}`;
      if (!bossDaily.has(key)) {
        bossDaily.set(key, {
          user_id: uid,
          boss_date: bossDate,
          boss_id: bossId,
          claimed_milk: 0,
          claimed_shards: 0,
          best_tier: null,
          best_damage_pct: 0,
          best_damage_raw: 0,
          attempts: 0,
        });
      }
      return [{ affectedRows: 1 }];
    }

    if (/^SELECT claimed_milk, claimed_shards/i.test(q)) {
      const [uid, bossDate] = params;
      const row = bossDaily.get(`${uid}:${bossDate}`);
      return [row ? [{ ...row }] : []];
    }

    if (/^UPDATE arena_boss_daily SET/i.test(q)) {
      const [claimed_milk, claimed_shards, best_tier, best_damage_pct, best_damage_raw, uid, bossDate] = params;
      const key = `${uid}:${bossDate}`;
      const row = bossDaily.get(key);
      if (row) {
        row.claimed_milk = claimed_milk;
        row.claimed_shards = claimed_shards;
        row.best_tier = best_tier;
        row.best_damage_pct = best_damage_pct;
        row.best_damage_raw = best_damage_raw;
        row.attempts += 1;
      }
      return [{ affectedRows: row ? 1 : 0 }];
    }

    if (/^INSERT IGNORE INTO wallet_ledger/i.test(q)) {
      let uid, currency, amount, reason, refId;
      if (q.includes("'milk'")) {
        [uid, amount, reason, refId] = params;
        currency = 'milk';
      } else if (q.includes("'stone_shard'") && q.includes("'shard_combine'")) {
        [uid, amount, refId] = params;
        currency = 'stone_shard';
        reason = 'shard_combine';
      } else if (q.includes("'stone'") && q.includes("'shard_combine'")) {
        [uid, amount, refId] = params;
        currency = 'stone';
        reason = 'shard_combine';
      } else if (q.includes("'stone_shard'")) {
        [uid, amount, reason, refId] = params;
        currency = 'stone_shard';
      }
      const dup = ledger.some((l) => l.user_id === uid && l.currency === currency && l.reason === reason && l.ref_id === refId);
      if (dup) return [{ affectedRows: 0 }];
      ledger.push({ user_id: uid, currency, amount, reason, ref_id: refId });
      return [{ affectedRows: 1 }];
    }

    if (/^SELECT COALESCE\(SUM\(amount\), 0\) AS total FROM wallet_ledger WHERE user_id = \? AND currency = 'stone_shard'/i.test(q)) {
      const uid = Number(params[0]);
      const total = ledger.filter((l) => l.user_id === uid && l.currency === 'stone_shard').reduce((s, l) => s + l.amount, 0);
      return [[{ total }]];
    }

    if (/^INSERT INTO user_progress \(user_id, total_xp/i.test(q)) {
      return [{ affectedRows: 1 }];
    }

    if (/^SELECT total_xp FROM user_progress/i.test(q)) {
      const uid = Number(params[0]);
      const total = ledger.filter((l) => l.user_id === uid && l.currency === 'milk' && l.amount > 0).reduce((s, l) => s + l.amount, 0);
      return [[{ total_xp: total }]];
    }

    if (/^SELECT currency,/i.test(q)) {
      const uid = Number(params[0]);
      const sums = new Map();
      for (const l of ledger) {
        if (l.user_id !== uid) continue;
        if (l.currency === 'milk' && l.amount >= 0) continue;
        sums.set(l.currency, (sums.get(l.currency) || 0) + l.amount);
      }
      return [[...sums.entries()].map(([currency, total]) => ({ currency, total }))];
    }

    if (/^INSERT INTO arena_matches/i.test(q)) {
      const id = nextMatchId++;
      matches.push({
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
      });
      return [{ insertId: id, affectedRows: 1 }];
    }

    if (/^SELECT \* FROM arena_matches WHERE id = \?/i.test(q)) {
      const m = matches.find((x) => Number(x.id) === Number(params[0]));
      return [m ? [{ ...m }] : []];
    }

    if (/^UPDATE arena_matches SET status = \?/i.test(q)) {
      const mId = Number(params[params.length - 1]);
      const m = matches.find((x) => Number(x.id) === mId);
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
        questions.push({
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
      return [questions.filter((r) => Number(r.match_id) === Number(params[0])).sort((a, b) => a.question_index - b.question_index)];
    }

    if (/^UPDATE arena_match_questions SET user_choice = \?/i.test(q)) {
      const [choice, isCorrect, answeredMs, timeMs, qid] = params;
      const row = questions.find((r) => r.id === qid);
      if (row) {
        row.user_choice = choice;
        row.is_correct = isCorrect;
        row.answered_at_ms = answeredMs;
        row.time_ms = timeMs;
      }
      return [{ affectedRows: 1 }];
    }

    if (/^UPDATE arena_match_questions SET served_at_ms = \?/i.test(q)) {
      const [servedMs, qid] = params;
      const row = questions.find((r) => r.id === qid);
      if (row) row.served_at_ms = servedMs;
      return [{ affectedRows: 1 }];
    }

    return [[]];
  };

  return {
    bossDaily,
    ledger,
    profile,
    matches,
    questions,
    execute,
    async getConnection() {
      return {
        execute,
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},
      };
    },
  };
}

test('TC-BS-01: Xoay vòng đúng 7 Boss hệ từ Thứ 2 đến Chủ nhật (giờ VN) + getBossDailyStatus', async () => {
  const expectedByDate = [
    ['2026-11-30T05:00:00Z', 'boss_mon_fire', 'draco', 'fire'],     // Thứ 2
    ['2026-12-01T05:00:00Z', 'boss_tue_water', 'flippy', 'water'],  // Thứ 3
    ['2026-12-02T05:00:00Z', 'boss_wed_wood', 'leafy', 'wood'],     // Thứ 4
    ['2026-12-03T05:00:00Z', 'boss_thu_metal', 'leo', 'metal'],     // Thứ 5
    ['2026-12-04T05:00:00Z', 'boss_fri_thunder', 'storm', 'thunder'], // Thứ 6
    ['2026-12-05T05:00:00Z', 'boss_sat_dark', 'shadow', 'dark'],    // Thứ 7
    ['2026-12-06T05:00:00Z', 'boss_sun_light', 'prisma', 'light'],  // Chủ nhật
  ];
  for (const [iso, bossId, speciesId, element] of expectedByDate) {
    const cfg = getDailyBossConfig(new Date(iso).getTime());
    assert.equal(cfg.bossId, bossId);
    assert.equal(cfg.speciesId, speciesId);
    assert.equal(cfg.element, element);
  }

  const db = createBossFakeDb();
  const status = await getBossDailyStatus(1, { nowMs: new Date('2026-12-04T05:00:00Z').getTime() }, db);
  assert.equal(status.boss.bossId, 'boss_fri_thunder');
  assert.equal(status.tiers.length, 3);
  assert.equal(status.daily.maxDailyMilk, 40);
  assert.equal(status.daily.maxDailyShards, 2);
});

test('TC-BS-02: Hết vé Đấu trường (tickets = 0) vẫn đánh Boss bình thường (0 vé, 0 LP)', async () => {
  const db = createBossFakeDb({ tickets: 0 });
  const started = await startArenaMatch(1, {
    mode: 'boss',
    bossTier: 'normal',
    enforceTickets: true,
  }, db);

  assert.equal(started.mode, 'boss');
  assert.equal(started.hasTicket, false);
  assert.equal(db.profile.tickets, 0);
  assert.equal(started.boss.tier, 'normal');
  assert.equal(started.boss.maxHp, 160);
});

test('TC-BS-03 & TC-BS-04 & TC-BS-05: Mốc <30%, thưởng phần bù High-Water Mark giữa các cấp & trần 40 Sữa + 2 Mảnh đá/ngày', async () => {
  const db = createBossFakeDb();
  const nowMs = new Date('2026-12-04T05:00:00Z').getTime();

  // TC-BS-03: Gây < 30% HP Boss -> 0 thưởng, vẫn ghi attempts = 1
  const r0 = await settleBossDailyReward(1, { bossId: 'boss_fri_thunder', bossTier: 'elite', damageRaw: 60, damagePct: 20, matchId: 1, nowMs }, db);
  assert.equal(r0.deltaMilk, 0);
  assert.equal(r0.deltaShards, 0);
  assert.equal(r0.attempts, 1);

  // TC-BS-04 Trận 1: Tinh Anh đạt 45% (Mốc 30% = 10 Sữa) -> +10 Sữa
  const r1 = await settleBossDailyReward(1, { bossId: 'boss_fri_thunder', bossTier: 'elite', damageRaw: 135, damagePct: 45, matchId: 2, nowMs }, db);
  assert.equal(r1.deltaMilk, 10);
  assert.equal(r1.deltaShards, 0);
  assert.equal(r1.claimedMilk, 10);

  // TC-BS-04 Trận 2: Tinh Anh đạt 100% (Mốc 100% = 25 Sữa + 1 Mảnh đá) -> chỉ nhận bù +15 Sữa + 1 Mảnh đá
  const r2 = await settleBossDailyReward(1, { bossId: 'boss_fri_thunder', bossTier: 'elite', damageRaw: 300, damagePct: 100, matchId: 3, nowMs }, db);
  assert.equal(r2.deltaMilk, 15);
  assert.equal(r2.deltaShards, 1);
  assert.equal(r2.claimedMilk, 25);
  assert.equal(r2.claimedShards, 1);

  // TC-BS-05 Trận 3: Huyền Thoại đạt 100% (40 Sữa + 2 Mảnh đá) -> nhận bù +15 Sữa + 1 Mảnh đá
  const r3 = await settleBossDailyReward(1, { bossId: 'boss_fri_thunder', bossTier: 'legendary', damageRaw: 460, damagePct: 100, matchId: 4, nowMs }, db);
  assert.equal(r3.deltaMilk, 15);
  assert.equal(r3.deltaShards, 1);
  assert.equal(r3.claimedMilk, 40);
  assert.equal(r3.claimedShards, 2);

  // TC-BS-05 Trận 4: Đánh tiếp Boss Thường 100% -> 0 thưởng thêm (chế độ Luyện tập)
  const r4 = await settleBossDailyReward(1, { bossId: 'boss_fri_thunder', bossTier: 'normal', damageRaw: 160, damagePct: 100, matchId: 5, nowMs }, db);
  assert.equal(r4.deltaMilk, 0);
  assert.equal(r4.deltaShards, 0);
  assert.equal(r4.isPracticeOnly, true);
  assert.equal(r4.claimedMilk, 40);
  assert.equal(r4.claimedShards, 2);
});

test('TC-BS-06: Tích đủ 10 Mảnh đá từ Boss tự động gộp thành +1 Đá nguyên tố (shard_combine)', async () => {
  const db = createBossFakeDb({ initialShards: 9 });
  const nowMs = new Date('2026-12-04T05:00:00Z').getTime();

  const res = await settleBossDailyReward(1, {
    bossId: 'boss_fri_thunder',
    bossTier: 'legendary',
    damageRaw: 460,
    damagePct: 100,
    matchId: 99,
    nowMs,
  }, db);

  assert.equal(res.deltaShards, 2);
  assert.equal(res.autoCombinedStones, 1);
  const stoneRow = db.ledger.find((l) => l.currency === 'stone' && l.reason === 'shard_combine');
  assert.ok(stoneRow);
  assert.equal(stoneRow.amount, 1);
  const remainingShards = db.ledger.filter((l) => l.currency === 'stone_shard').reduce((s, l) => s + l.amount, 0);
  assert.equal(remainingShards, 1); // 9 + 2 - 10 = 1
});

test('TC-BS-07: HP người chơi chạm 0 giữa trận Boss -> chuyển trạng thái exhausted (×0.70) vẫn đánh hết 10 câu', () => {
  const weakPlayer = { speciesId: 'cowdi', evolution: 0, skills: { listening: 1, speaking: 20, reading: 1, writing: 1 } };
  const bossCfg = getDailyBossConfig(new Date('2026-11-30T05:00:00Z').getTime());
  const strongBoss = buildBossSnapshot(bossCfg, 'legendary');

  const answersA = Array.from({ length: 10 }, () => ({ correct: true, timeMs: 2500 }));
  const answersB = Array.from({ length: 10 }, () => ({ correct: true, timeMs: 2500 }));

  const sim = simulateBattle(weakPlayer, strongBoss, answersA, answersB, 'boss_exhausted_test', {
    opponentMaxHp: strongBoss.bossMaxHp,
    exhaustedDamageMult: ARENA_CONFIG.BOSS.EXHAUSTED_DAMAGE_MULT,
    stopOnOpponentZero: true,
  });

  assert.equal(sim.challenger.hp, 0);
  assert.equal(sim.challenger.isExhausted, true);
  assert.equal(sim.questions, 10);
  // Đảm bảo có ít nhất 1 đòn đánh của người chơi khi exhausted
  assert.ok(sim.log.some((e) => e.side === 'challenger' && e.type === 'attack' && e.exhausted === true));
  assert.ok(sim.totalDamageToOpponent > 0);
});

test('TC-BS-08: Hạ gục Boss trước câu 10 (STOP_ON_BOSS_DEFEAT) & finishArenaMatch idempotent đúng 1 lần thưởng', async () => {
  // Pet mạnh C5 khắc hệ đánh Boss Thường 160 HP sẽ hạ gục trước câu 10
  const db = createBossFakeDb({
    tickets: 0,
    petData: makePetData('flippy', 4, 200),
  });
  const nowMs = new Date('2026-11-30T05:00:00Z').getTime(); // Thứ 2: Draco Hỏa (Thủy Flippy khắc hệ ×1.2)

  const started = await startArenaMatch(1, { mode: 'boss', bossTier: 'normal', nowMs }, db);
  let defeatedEarly = false;
  let answeredCount = 0;

  for (let i = 0; i < 10; i++) {
    const qRow = db.questions.find((q) => q.match_id === started.matchId && q.question_index === i);
    const ans = await answerArenaMatch(1, started.matchId, { questionIndex: i, choice: qRow.correct_index }, db);
    answeredCount += 1;
    if (ans.boss?.bossDefeated) {
      defeatedEarly = true;
      assert.equal(ans.finished, true);
      assert.equal(ans.boss.bossDamagePct, 100);
      break;
    }
  }

  assert.equal(defeatedEarly, true, 'Pet C5 khắc hệ phải hạ gục Boss Thường 160 HP trước hoặc tại câu 10');
  assert.ok(answeredCount <= 10);

  const f1 = await finishArenaMatch(1, started.matchId, db, { nowMs });
  assert.equal(f1.winner, 'challenger');
  assert.equal(f1.challengerLpDelta, 0);
  assert.equal(f1.bossResult.damagePct, 100);
  assert.equal(f1.bossResult.deltaMilk, 15);
  assert.equal(db.profile.lp, 300, 'Đánh Boss không thay đổi LP');
  assert.equal(db.profile.wins_this_week, 2, 'Đánh Boss không cộng Rương tuần');

  // Gọi finish lần 2 -> idempotent, không cộng Sữa thêm
  const milkBefore = db.ledger.filter((l) => l.currency === 'milk').reduce((s, l) => s + l.amount, 0);
  const f2 = await finishArenaMatch(1, started.matchId, db, { nowMs });
  assert.equal(f2.alreadyFinished, true);
  const milkAfter = db.ledger.filter((l) => l.currency === 'milk').reduce((s, l) => s + l.amount, 0);
  assert.equal(milkAfter, milkBefore);
});

test('TC-BS-09: Pet người chơi hết HP (0 HP) khi đánh Boss -> kết thúc sớm & tổng kết ngay (STOP_ON_PLAYER_DEFEAT)', async () => {
  const db = createBossFakeDb({
    tickets: 0,
    petData: makePetData('cowdi', 0, 1),
  });
  const nowMs = new Date('2026-12-04T05:00:00Z').getTime();

  const started = await startArenaMatch(1, { mode: 'boss', bossTier: 'legendary', nowMs }, db);
  let playerDefeatedEarly = false;
  let answeredCount = 0;

  for (let i = 0; i < 10; i++) {
    const qRow = db.questions.find((q) => q.match_id === started.matchId && q.question_index === i);
    // Chọn sai để Boss đánh nhanh hết HP
    const wrongChoice = (Number(qRow.correct_index) + 1) % 4;
    const ans = await answerArenaMatch(1, started.matchId, { questionIndex: i, choice: wrongChoice }, db);
    answeredCount += 1;
    if (ans.boss?.playerDefeated) {
      playerDefeatedEarly = true;
      assert.equal(ans.finished, true);
      assert.equal(ans.hp.me, 0);
      break;
    }
  }

  assert.equal(playerDefeatedEarly, true, 'Pet C1 đấu Boss Huyền Thoại khi HP về 0 phải kết thúc trận ngay');
  assert.ok(answeredCount < 10, `Phải dừng trước câu 10 (thực tế: ${answeredCount})`);

  const fin = await finishArenaMatch(1, started.matchId, db, { nowMs });
  assert.equal(fin.winner, 'opponent');
  assert.equal(fin.mode, 'boss');
  assert.equal(fin.challengerLpDelta, 0);
});

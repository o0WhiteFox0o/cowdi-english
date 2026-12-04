import test from 'node:test';
import assert from 'node:assert/strict';

import { simulateRace } from '../../shared/minigame-race.js';
import { computeCopyTargetWinRate, toLessonsBand } from '../../shared/learning-score.js';
import {
  computeCopyProfile,
  clearCopyProfileCache,
  filterIncomingPlayerEvents,
  getMinigameOpponents,
  startMinigameMatch,
  finishMinigameMatch,
} from '../utils/minigame-copy.js';

test('simulateRace: tất định với cùng seed, bản sao thắng nếu người chơi đứng yên, bản sao sai không gây sát thương', () => {
  const playerEvents = [
    { atMs: 1200, correct: true },
    { atMs: 3200, correct: true },
    { atMs: 5200, correct: false },
  ];
  const copyEvents = [
    { atMs: 1500, correct: false }, // vấp → 0 dmg
    { atMs: 3000, correct: true },
    { atMs: 6000, correct: true },
  ];

  const r1 = simulateRace({ playerEvents, copyEvents, seed: 'race_seed_1' });
  const r2 = simulateRace({ playerEvents, copyEvents, seed: 'race_seed_1' });
  assert.deepEqual(r1, r2);

  // Bước bản sao sai (atMs=1500) phải có dmg = 0 và không làm đổi HP hai bên
  const stumbleStep = r1.timeline.find((t) => t.side === 'copy' && !t.correct);
  assert.ok(stumbleStep);
  assert.equal(stumbleStep.dmg, 0);

  // Người chơi đứng yên → bản sao tự tấn công hạ 0 HP và thắng
  const idleRace = simulateRace({
    playerEvents: [],
    copyEvents: Array.from({ length: 10 }, (_, i) => ({ atMs: (i + 1) * 1500, correct: true })),
    seed: 'idle_seed',
  });
  assert.equal(idleRace.winner, 'copy');
  assert.equal(idleRace.playerHp, 0);
  assert.equal(idleRace.copyHp, 100);
});

test('computeCopyTargetWinRate & toLessonsBand: đúng công thức và ẩn số bài chính xác', () => {
  const even = computeCopyTargetWinRate(20, 20);
  assert.equal(even.ratio, 1);
  assert.equal(even.pTarget, 0.5);
  assert.equal(even.lessonsBand, null);

  const doubleFriend = computeCopyTargetWinRate(10, 30); // (30+10)/(10+10) = 2
  assert.equal(doubleFriend.ratio, 2);
  assert.equal(doubleFriend.pTarget, 0.2);
  assert.ok(['1-3', '4-10', '10+'].includes(doubleFriend.lessonsBand));

  assert.equal(toLessonsBand(0), null);
  assert.equal(toLessonsBand(2), '1-3');
  assert.equal(toLessonsBand(7), '4-10');
  assert.equal(toLessonsBand(25), '10+');
});

test('computeCopyProfile: hội tụ sát P_target và tận dụng bucket cache', () => {
  clearCopyProfileCache();
  const p1 = computeCopyProfile({ pMe: 0.72, tMe: 4200, pTarget: 0.5, gameId: 'word-catch', seed: 's1' });
  assert.ok(p1.pCopy >= 0.3 && p1.pCopy <= 0.97);
  assert.ok(p1.tCopy >= 1000 && p1.tCopy <= 15000);
  assert.ok(Array.isArray(p1.copyEvents) && p1.copyEvents.length > 0);
  assert.ok(p1.calibrationMiss < 0.08);

  // Lần 2 cùng bucket nhưng khác seed → hit cache (khớp pCopy/tCopy) nhưng lịch sự kiện sinh theo seed mới
  const p2 = computeCopyProfile({ pMe: 0.72, tMe: 4200, pTarget: 0.5, gameId: 'word-catch', seed: 's2' });
  assert.equal(p2.pCopy, p1.pCopy);
  assert.equal(p2.tCopy, p1.tCopy);
  assert.notDeepEqual(p2.copyEvents, p1.copyEvents);
});

test('filterIncomingPlayerEvents: chặn sự kiện giả (lùi thời gian, spam <300ms, vượt quá thời gian server)', () => {
  const { events } = filterIncomingPlayerEvents(
    [],
    [
      { atMs: 1000, correct: true },
      { atMs: 1100, correct: true },  // < 300ms → bỏ
      { atMs: 900, correct: true },   // giảm dần → bỏ
      { atMs: 1500, correct: false }, // hợp lệ
      { atMs: 99999, correct: true }, // vượt quá elapsed (5000) + 2000 → bỏ
    ],
    5000
  );
  assert.deepEqual(events, [
    { atMs: 1000, correct: true },
    { atMs: 1500, correct: false },
  ]);
});

test('getMinigameOpponents & startMinigameMatch: kiểm quan hệ bạn bè và không rò PII/thông số nội bộ', async () => {
  const mockDb = {
    async execute(sql, params) {
      if (sql.includes('FROM friendships') && sql.includes('IF(user_low')) {
        return [[{ friend_id: 2 }]];
      }
      if (sql.includes('FROM friendships') && sql.includes('user_low = ? AND user_high = ?')) {
        const [low, high] = params;
        if (low === 1 && high === 2) return [[{ status: 'accepted' }]];
        return [[]];
      }
      if (sql.includes('FROM users u') && sql.includes('WHERE u.id IN')) {
        return [[{
          id: 2,
          nickname: 'Minh Anh',
          display_name: 'Nguyen Van Google Real',
          avatar_url: 'https://lh3.googleusercontent.com/secret',
          progress_nickname: null,
          pet_data: JSON.stringify({ activePetId: 'p1', collection: { p1: { speciesId: 'foxie', evolution: 2 } } }),
        }]];
      }
      if (sql.includes('FROM user_lesson_first_completions')) {
        return [[
          { user_id: 2, lesson_id: 'greetings' },
          { user_id: 2, lesson_id: 'family' },
        ]];
      }
      return [[]];
    },
  };

  const oppRes = await getMinigameOpponents(1, 'word-catch', mockDb);
  assert.equal(oppRes.opponents.length, 1);
  const opp = oppRes.opponents[0];
  assert.equal(opp.nickname, 'Minh Anh');
  assert.equal(opp.speciesId, 'foxie');
  assert.equal(opp.evolution, 2);
  // Kiểm không rò PII và thông số nội bộ
  const serialized = JSON.stringify(opp);
  assert.ok(!serialized.includes('Google Real'));
  assert.ok(!serialized.includes('googleusercontent'));
  assert.equal(opp.display_name, undefined);
  assert.equal(opp.avatar_url, undefined);
  assert.equal(opp.lessonsToEven, undefined);
  assert.equal(opp.pTarget, undefined);
  assert.equal(opp.ratio, undefined);

  // Tự chọn chính mình → 400 invalid_friend
  await assert.rejects(
    () => startMinigameMatch(1, { mode: 'friend_copy', gameId: 'word-catch', friendId: 1 }, mockDb),
    (err) => err.status === 400 && err.code === 'invalid_friend'
  );

  // Không phải bạn bè (user 3) → 403 not_friends
  await assert.rejects(
    () => startMinigameMatch(1, { mode: 'friend_copy', gameId: 'word-catch', friendId: 3 }, mockDb),
    (err) => err.status === 403 && err.code === 'not_friends'
  );

  // Mode ngoài {practice, friend_copy} → 400 invalid_mode
  await assert.rejects(
    () => startMinigameMatch(1, { mode: 'ranked', gameId: 'word-catch' }, mockDb),
    (err) => err.status === 400 && err.code === 'invalid_mode'
  );
});

test('finishMinigameMatch: tính thưởng trong trần ngày & idempotent khi gọi 2 lần', async () => {
  let matchRow = {
    id: 55,
    challenger_id: 1,
    mode: 'friend_copy',
    status: 'in_progress',
    seed: 'finish_seed',
    game_id: 'word-catch',
    bot_answers_json: JSON.stringify([{ atMs: 5000, correct: false }]),
    challenger_answers_json: JSON.stringify([
      { atMs: 1000, correct: true },
      { atMs: 2000, correct: true },
      { atMs: 3000, correct: true },
      { atMs: 4000, correct: true },
      { atMs: 5000, correct: true },
      { atMs: 6000, correct: true },
      { atMs: 7000, correct: true },
    ]),
    started_at: new Date(Date.now() - 15000).toISOString(),
    winner: 'pending',
    reward_milk: 0,
    challenger_score: 0,
    opponent_score: 0,
  };
  let milkGrantedCount = 0;

  const mockDb = {
    async execute(sql, params) {
      if (sql.includes('FROM arena_matches') && sql.includes('FOR UPDATE')) {
        return [[{ ...matchRow }]];
      }
      if (sql.includes("reason = 'practice'") && sql.includes('SUM(amount)')) {
        return [[{ earned: 100 }]]; // Đã nhận 100/120 → còn lại 20
      }
      if (sql.includes('INSERT IGNORE INTO wallet_ledger')) {
        milkGrantedCount += 1;
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('UPDATE arena_matches')) {
        matchRow.status = 'finished';
        matchRow.winner = params[0];
        matchRow.challenger_score = params[1];
        matchRow.opponent_score = params[2];
        matchRow.reward_milk = params[3];
        return [{ affectedRows: 1 }];
      }
      if (sql.includes('SELECT total_xp FROM user_progress')) {
        return [[{ total_xp: 200 }]];
      }
      if (sql.includes('FROM wallet_ledger') && sql.includes('GROUP BY currency')) {
        return [[]];
      }
      return [{ affectedRows: 1 }];
    },
  };

  const first = await finishMinigameMatch(1, 55, { endAtMs: 8000 }, mockDb);
  assert.equal(first.winner, 'player');
  assert.equal(first.rewardMilk, 20); // Bị kẹp theo trần còn lại 20 Sữa
  assert.equal(milkGrantedCount, 1);

  // Gọi finish lần 2 → idempotent, không cộng Sữa thêm
  const second = await finishMinigameMatch(1, 55, { endAtMs: 8000 }, mockDb);
  assert.equal(second.alreadyFinished, true);
  assert.equal(second.rewardMilk, 20);
  assert.equal(milkGrantedCount, 1);
});

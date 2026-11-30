import test from 'node:test';
import assert from 'node:assert/strict';
import { GACHA_CONFIG } from '../../shared/game-config.js';
import {
  rollWithPity,
  buyGachaTicket,
  pullStandardGacha,
  claimInviteStarter,
} from '../utils/gacha-manager.js';

function makeSeededRng(seed = 20261130) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function createPityMockDb({
  initialGem = 0,
  initialTicket = 0,
  initialPity = { pulls_since_limited: 0, pulls_since_epic: 0, total_pulls: 0 },
} = {}) {
  const state = {
    ledger: [],
    history: [],
    giftCards: [],
    progress: new Map([[1, { pet_data: JSON.stringify({ collection: {} }) }]]),
    pity: new Map([[1, { ...initialPity }]]),
    streak: new Map([[1, { freeze_count: 0 }]]),
  };
  if (initialGem > 0) {
    state.ledger.push({ user_id: 1, currency: 'gem', amount: initialGem, reason: 'seed', ref_id: 'seed_gem' });
  }
  if (initialTicket > 0) {
    state.ledger.push({ user_id: 1, currency: 'gacha_ticket', amount: initialTicket, reason: 'seed', ref_id: 'seed_tkt' });
  }

  let lockChain = Promise.resolve();
  let nextCardId = 1;

  function execQuery(sql, params = [], tx = null) {
    const q = sql.trim().replace(/\s+/g, ' ');
    const ledgerView = tx ? [...state.ledger, ...tx.ledger] : state.ledger;

    if (q.startsWith('CREATE TABLE IF NOT EXISTS') || q.startsWith('SELECT COLUMN_NAME FROM INFORMATION_SCHEMA')) {
      return [[
        { COLUMN_NAME: 'starter_choice' },
        { COLUMN_NAME: 'starter_species' },
        { COLUMN_NAME: 'gift_card_id' },
        { COLUMN_NAME: 'pity_forced' },
        { COLUMN_NAME: 'batch_ref' },
      ]];
    }
    if (q.startsWith('INSERT IGNORE INTO user_progress') || q.startsWith('INSERT IGNORE INTO gacha_pity')) {
      return [{ affectedRows: 0 }];
    }
    if (q.includes('FROM user_progress WHERE user_id = ?')) {
      const [userId] = params;
      return [[state.progress.get(userId) || { pet_data: JSON.stringify({ collection: {} }) }]];
    }
    if (q.includes('FROM gacha_pity WHERE user_id = ?')) {
      const [userId] = params;
      const p = state.pity.get(userId) || { pulls_since_limited: 0, pulls_since_epic: 0, total_pulls: 0 };
      return [[{ ...p }]];
    }
    if (q.startsWith('UPDATE gacha_pity SET')) {
      const [sinceLim, sinceEpic, totalPulls, userId] = params;
      const update = { userId, pulls_since_limited: sinceLim, pulls_since_epic: sinceEpic, total_pulls: totalPulls };
      if (tx) tx.pityUpdate = update;
      else state.pity.set(userId, { pulls_since_limited: sinceLim, pulls_since_epic: sinceEpic, total_pulls: totalPulls });
      return [{ affectedRows: 1 }];
    }
    if (q.startsWith('UPDATE user_progress SET pet_data = ? WHERE user_id = ?')) {
      const [petDataJson, userId] = params;
      if (tx) tx.petDataUpdate = { userId, pet_data: petDataJson };
      else state.progress.set(userId, { pet_data: petDataJson });
      return [{ affectedRows: 1 }];
    }
    if (q.includes('FROM wallet_ledger') && q.includes('GROUP BY currency')) {
      const [userId] = params;
      const sums = new Map();
      for (const row of ledgerView) {
        if (row.user_id !== userId) continue;
        sums.set(row.currency, (sums.get(row.currency) || 0) + Number(row.amount));
      }
      return [[...sums.entries()].map(([currency, total]) => ({ currency, total }))];
    }
    if (q.startsWith('INSERT INTO wallet_ledger') || q.startsWith('INSERT IGNORE INTO wallet_ledger')) {
      let currency = 'milk';
      let reason = 'gacha_pull';
      let [userId, amount, refId] = params;
      if (q.includes("'gem', ?, 'gacha_ticket_purchase'")) {
        currency = 'gem';
        reason = 'gacha_ticket_purchase';
      } else if (q.includes("'gacha_ticket', ?, 'gacha_ticket_purchase'")) {
        currency = 'gacha_ticket';
        reason = 'gacha_ticket_purchase';
      } else if (q.includes("'gacha_ticket', ?, 'gacha_pull'")) {
        currency = 'gacha_ticket';
        reason = 'gacha_pull';
      } else if (q.includes("'milk', ?, 'gacha_pull'")) {
        currency = 'milk';
      } else if (q.includes("'stone_shard', ?, 'gacha_pull'")) {
        currency = 'stone_shard';
      } else if (q.includes("'gem', ?, 'gacha_duplicate'")) {
        currency = 'gem';
        reason = 'gacha_duplicate';
      }
      const row = { user_id: userId, currency, amount: Number(amount), reason, ref_id: refId };
      if (tx) tx.ledger.push(row);
      else state.ledger.push(row);
      return [{ affectedRows: 1 }];
    }
    if (q.startsWith('INSERT INTO pet_gift_cards')) {
      const [ownerId, speciesId, sourceRefId] = params;
      const card = { id: nextCardId++, owner_id: ownerId, species_id: speciesId, source_ref_id: sourceRefId, status: 'held' };
      if (tx) tx.giftCards.push(card);
      else state.giftCards.push(card);
      return [{ insertId: card.id, affectedRows: 1 }];
    }
    if (q.startsWith('INSERT INTO gacha_history')) {
      const row = q.includes('pity_forced')
        ? {
            user_id: params[0],
            tier: params[1],
            reward_type: params[2],
            reward_id: params[3],
            reward_amount: params[4],
            is_duplicate: params[5],
            pity_forced: params[6],
            batch_ref: params[7],
          }
        : { user_id: params[0], pool_type: 'starter_pull', tier: params[1], reward_id: params[2] };
      if (tx) tx.history.push(row);
      else state.history.push(row);
      return [{ affectedRows: 1 }];
    }
    if (q.startsWith('SELECT freeze_count FROM user_streak_state')) {
      const [userId] = params;
      return [[state.streak.get(userId) || { freeze_count: 0 }]];
    }
    if (q.startsWith('SELECT cosmetic_id FROM owned_cosmetics')) {
      return [[]];
    }
    return [{ affectedRows: 1 }];
  }

  return {
    state,
    async execute(sql, params) {
      return execQuery(sql, params, null);
    },
    async getConnection() {
      let releaseLock = null;
      let tx = null;
      return {
        async beginTransaction() {
          tx = { ledger: [], history: [], giftCards: [], pityUpdate: null, petDataUpdate: null };
        },
        async execute(sql, params = []) {
          const q = sql.trim().replace(/\s+/g, ' ');
          if (q.includes('FROM user_progress') && q.includes('FOR UPDATE')) {
            let myResolve;
            const prev = lockChain;
            lockChain = new Promise((r) => { myResolve = r; });
            await prev;
            releaseLock = myResolve;
          }
          await new Promise((r) => setTimeout(r, 3));
          return execQuery(sql, params, tx);
        },
        async commit() {
          state.ledger.push(...tx.ledger);
          state.history.push(...tx.history);
          state.giftCards.push(...tx.giftCards);
          if (tx.pityUpdate) {
            state.pity.set(tx.pityUpdate.userId, {
              pulls_since_limited: tx.pityUpdate.pulls_since_limited,
              pulls_since_epic: tx.pityUpdate.pulls_since_epic,
              total_pulls: tx.pityUpdate.total_pulls,
            });
          }
          if (tx.petDataUpdate) {
            state.progress.set(tx.petDataUpdate.userId, { pet_data: tx.petDataUpdate.pet_data });
          }
          tx = null;
          if (releaseLock) { releaseLock(); releaseLock = null; }
        },
        async rollback() {
          tx = null;
          if (releaseLock) { releaseLock(); releaseLock = null; }
        },
        release() {
          if (releaseLock) { releaseLock(); releaseLock = null; }
        },
      };
    },
  };
}

test('PITY-1: Mô phỏng 200 000 lượt với rollWithPity — max gap Giới hạn ≤ 60, Sử thi+ ≤ 10, tỉ lệ Giới hạn 4,6% ± 0,3% và Sử thi+ 16% ± 0,5%', () => {
  const rng = makeSeededRng(20261130);
  const N = 200_000;
  let pityState = { sinceLimited: 0, sinceEpic: 0, totalPulls: 0 };
  let maxGapLimited = 0;
  let maxGapEpicPlus = 0;
  let gapLimited = 0;
  let gapEpicPlus = 0;
  const counts = { common: 0, rare: 0, epic: 0, limited: 0 };

  for (let i = 0; i < N; i++) {
    const { outcome, nextState } = rollWithPity(pityState, {}, rng);
    pityState = nextState;
    counts[outcome.tier] += 1;
    gapLimited += 1;
    gapEpicPlus += 1;

    if (outcome.tier === 'limited') {
      if (gapLimited > maxGapLimited) maxGapLimited = gapLimited;
      if (gapEpicPlus > maxGapEpicPlus) maxGapEpicPlus = gapEpicPlus;
      gapLimited = 0;
      gapEpicPlus = 0;
    } else if (outcome.tier === 'epic') {
      if (gapEpicPlus > maxGapEpicPlus) maxGapEpicPlus = gapEpicPlus;
      gapEpicPlus = 0;
    }
  }

  assert.ok(maxGapLimited <= GACHA_CONFIG.PITY.LIMITED_HARD, `maxGapLimited=${maxGapLimited}`);
  assert.ok(maxGapEpicPlus <= GACHA_CONFIG.PITY.EPIC_PLUS_EVERY, `maxGapEpicPlus=${maxGapEpicPlus}`);

  const limitedRate = counts.limited / N;
  const epicPlusRate = (counts.epic + counts.limited) / N;
  assert.ok(Math.abs(limitedRate - 0.046) <= 0.003, `limitedRate=${(limitedRate * 100).toFixed(3)}%`);
  assert.ok(Math.abs(epicPlusRate - 0.16) <= 0.005, `epicPlusRate=${(epicPlusRate * 100).toFixed(3)}%`);
});

test('PITY-2: Ép bảo hiểm — sinceLimited=59 ép Giới hạn & reset cả 2 bộ đếm; sinceEpic=9 ép Sử thi hoặc Giới hạn', () => {
  // sinceLimited = 59 -> lượt kế chắc chắn ra Giới hạn dù rng luôn trả 0 (bình thường là common)
  const rLim = rollWithPity({ sinceLimited: 59, sinceEpic: 5, totalPulls: 59 }, {}, () => 0);
  assert.equal(rLim.forced, 'limited');
  assert.equal(rLim.outcome.tier, 'limited');
  assert.equal(rLim.outcome.pityForced, 'limited');
  assert.equal(rLim.nextState.sinceLimited, 0);
  assert.equal(rLim.nextState.sinceEpic, 0);

  // sinceEpic = 9, rng=0.1 (< 8/11) -> ép Sử thi, reset sinceEpic, sinceLimited tăng lên
  const rEpic = rollWithPity({ sinceLimited: 9, sinceEpic: 9, totalPulls: 9 }, {}, () => 0.1);
  assert.equal(rEpic.forced, 'epic');
  assert.equal(rEpic.outcome.tier, 'epic');
  assert.equal(rEpic.nextState.sinceEpic, 0);
  assert.equal(rEpic.nextState.sinceLimited, 10);

  // sinceEpic = 9, rng=0.9 (>= 8/11) -> ra Giới hạn, reset cả 2
  const rEpicLim = rollWithPity({ sinceLimited: 9, sinceEpic: 9, totalPulls: 9 }, {}, () => 0.9);
  assert.equal(rEpicLim.forced, 'epic');
  assert.equal(rEpicLim.outcome.tier, 'limited');
  assert.equal(rEpicLim.nextState.sinceEpic, 0);
  assert.equal(rEpicLim.nextState.sinceLimited, 0);
});

test('PITY-3: Quay 10 với 9 vé -> lỗi, không trừ vé, không ghi history', async () => {
  const db = createPityMockDb({ initialTicket: 9 });
  const res = await pullStandardGacha(1, db, { count: 10 });
  assert.equal(res.ok, false);
  const ticketSum = db.state.ledger.filter((l) => l.currency === 'gacha_ticket').reduce((s, l) => s + l.amount, 0);
  assert.equal(ticketSum, 9);
  assert.equal(db.state.history.length, 0);
});

test('PITY-4: Quay 10 với 10 vé -> trừ đúng 10, ghi 10 dòng history cùng batch_ref, bộ đếm cập nhật đúng', async () => {
  const db = createPityMockDb({ initialTicket: 10 });
  const res = await pullStandardGacha(1, db, { count: 10, rng: makeSeededRng(42) });
  assert.equal(res.ok, true);
  assert.equal(res.outcomes.length, 10);
  assert.ok(res.batchRef && res.batchRef.startsWith('pull10:'));

  const ticketLedger = db.state.ledger.filter((l) => l.currency === 'gacha_ticket');
  const ticketSum = ticketLedger.reduce((s, l) => s + l.amount, 0);
  assert.equal(ticketSum, 0);
  assert.equal(ticketLedger.some((l) => l.amount === -10 && l.reason === 'gacha_pull'), true);

  assert.equal(db.state.history.length, 10);
  assert.equal(db.state.history.every((h) => h.batch_ref === res.batchRef), true);
  assert.equal(res.pity.totalPulls, 10);
  assert.ok(res.outcomes.some((o) => o.tier === 'epic' || o.tier === 'limited'));
});

test('PITY-5: Trùng trong cùng lượt quay 10 (ép 2 lần ra cùng 1 pet Sử thi) -> lần 2 đổi +10 Gem (isDuplicate=true)', async () => {
  const db = createPityMockDb({ initialTicket: 10 });
  // rng = 0.90 luôn rơi bậc Epic (0.89..0.97) và chọn cùng 1 speciesId (index gần cuối của weighted list)
  // Ở lượt 10 cũng không ép limited vì sinceLimited < 60, nên cả 10 lượt đều ra cùng 1 pet Epic!
  const res = await pullStandardGacha(1, db, { count: 10, rng: () => 0.90 });
  assert.equal(res.ok, true);
  assert.equal(res.outcomes[0].rewardType, 'pet');
  assert.equal(res.outcomes[0].isDuplicate, false);
  // Lượt thứ 2 trở đi phải nhận diện là trùng ngay trong cùng lượt quay 10 -> +10 Gem
  assert.equal(res.outcomes[1].rewardType, 'gem');
  assert.equal(res.outcomes[1].isDuplicate, true);
  assert.equal(res.outcomes[1].amount, GACHA_CONFIG.DUPLICATE_EPIC_GEM);
  assert.equal(res.outcomes[1].rewardId, res.outcomes[0].rewardId);
});

test('PITY-6: Gọi song song 2 lần quay 10 với đúng 10 vé -> chỉ 1 lần thành công', async () => {
  const db = createPityMockDb({ initialTicket: 10 });
  const [r1, r2] = await Promise.all([
    pullStandardGacha(1, db, { count: 10, rng: makeSeededRng(100) }),
    pullStandardGacha(1, db, { count: 10, rng: makeSeededRng(200) }),
  ]);
  const okCount = [r1, r2].filter((r) => r.ok).length;
  assert.equal(okCount, 1);
  const ticketSum = db.state.ledger.filter((l) => l.currency === 'gacha_ticket').reduce((s, l) => s + l.amount, 0);
  assert.equal(ticketSum, 0);
  assert.equal(db.state.history.length, 10);
});

test('PITY-7: Mua 10 vé với 499 Gem -> lỗi; 500 Gem -> +10 vé, Gem = 0 (không giảm giá)', async () => {
  const db499 = createPityMockDb({ initialGem: 499 });
  const failRes = await buyGachaTicket(1, db499, { count: 10 });
  assert.equal(failRes.ok, false);
  assert.equal(db499.state.ledger.filter((l) => l.currency === 'gacha_ticket').length, 0);

  const db500 = createPityMockDb({ initialGem: 500 });
  const okRes = await buyGachaTicket(1, db500, { count: 10 });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.wallet.gem, 0);
  assert.equal(okRes.wallet.gacha_ticket, 10);
});

test('PITY-8: Lượt quay pet khởi đầu (thiệp mời) KHÔNG làm đổi bộ đếm bảo hiểm', async () => {
  const db = createPityMockDb({
    initialPity: { pulls_since_limited: 17, pulls_since_epic: 4, total_pulls: 17 },
  });
  await claimInviteStarter({ userId: 1, code: 'INV01', starterChoice: 'pull', db });
  const pityAfter = db.state.pity.get(1);
  assert.equal(pityAfter.pulls_since_limited, 17);
  assert.equal(pityAfter.pulls_since_epic, 4);
  assert.equal(pityAfter.total_pulls, 17);
});

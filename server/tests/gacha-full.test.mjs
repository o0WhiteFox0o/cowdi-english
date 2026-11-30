import test from 'node:test';
import assert from 'node:assert/strict';
import { GACHA_CONFIG, isPetImageComplete } from '../../shared/game-config.js';
import { rollStandardGachaOutcome } from '../utils/gacha-manager.js';
import {
  createGiftCard,
  expireGiftCards,
  reserveGiftCardForInvite,
  claimGiftCardForNewUser,
} from '../utils/gift-cards.js';
import {
  grantWeeklyNewLessonsGachaTicket,
  grantPathCompletionGachaTickets,
} from '../utils/wallet.js';

function makeSeededRng(seed = 20261129) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function createInMemoryGiftDb() {
  let nextCardId = 1;
  const state = {
    cards: [],
    ledger: [],
    progress: new Map([[2, { pet_data: JSON.stringify({ collection: {} }) }]]),
    claims: [],
  };

  const db = {
    state,
    async execute(sql, params = []) {
      const q = sql.trim().replace(/\s+/g, ' ');
      if (q.startsWith('CREATE TABLE IF NOT EXISTS') || q.startsWith('SELECT COLUMN_NAME FROM INFORMATION_SCHEMA')) {
        return [[{ COLUMN_NAME: 'gift_card_id' }]];
      }
      if (q.startsWith('INSERT INTO pet_gift_cards')) {
        const [ownerId, speciesId, sourceRefId, expiryDays] = params;
        const card = {
          id: nextCardId++,
          owner_id: ownerId,
          species_id: speciesId,
          status: 'held',
          invite_code: null,
          recipient_id: null,
          source_ref_id: sourceRefId,
          created_at: new Date(),
          expires_at: new Date(Date.now() + Number(expiryDays || 60) * 86400000),
          sent_at: null,
          claimed_at: null,
          expired_at: null,
        };
        state.cards.push(card);
        return [{ insertId: card.id, affectedRows: 1 }];
      }
      if (q.startsWith('UPDATE pet_gift_cards c JOIN invites')) {
        return [{ affectedRows: 0 }];
      }
      if (q.startsWith('SELECT id, owner_id, species_id FROM pet_gift_cards WHERE status = \'held\'')) {
        const now = Date.now();
        const rows = state.cards.filter((c) => c.status === 'held' && c.expires_at.getTime() <= now
          && (!params.length || c.owner_id === params[0]));
        return [rows];
      }
      if (q.startsWith('UPDATE pet_gift_cards SET status = \'expired\'')) {
        const [id] = params;
        const c = state.cards.find((x) => x.id === id && x.status === 'held');
        if (!c) return [{ affectedRows: 0 }];
        c.status = 'expired';
        c.expired_at = new Date();
        return [{ affectedRows: 1 }];
      }
      if (q.startsWith('INSERT IGNORE INTO wallet_ledger')) {
        if (q.includes("'gem', ?")) {
          const [userId, amount, refId] = params;
          const dup = state.ledger.some((l) => l.user_id === userId && l.currency === 'gem' && l.reason === 'gift_card_expired' && l.ref_id === refId);
          if (dup) return [{ affectedRows: 0 }];
          state.ledger.push({ user_id: userId, currency: 'gem', amount, reason: 'gift_card_expired', ref_id: refId });
          return [{ affectedRows: 1 }];
        }
        const [userId, amount, refId] = params;
        const reason = q.includes("'weekly_quest'") ? 'weekly_quest' : 'path_complete';
        const dup = state.ledger.some((l) => l.user_id === userId && l.currency === 'gacha_ticket' && l.reason === reason && l.ref_id === refId);
        if (dup) return [{ affectedRows: 0 }];
        state.ledger.push({ user_id: userId, currency: 'gacha_ticket', amount, reason, ref_id: refId });
        return [{ affectedRows: 1 }];
      }
      if (q.startsWith('SELECT COUNT(*) AS cnt FROM pet_gift_cards')) {
        const [ownerId] = params;
        const cnt = state.cards.filter((c) => c.owner_id === ownerId && (c.status === 'sent' || c.status === 'claimed')).length;
        return [[{ cnt }]];
      }
      if (q.startsWith('SELECT id, species_id, status FROM pet_gift_cards WHERE id = ? AND owner_id = ?')) {
        const [id, ownerId] = params;
        const c = state.cards.find((x) => x.id === id && x.owner_id === ownerId);
        return [[c || null]];
      }
      if (q.startsWith('UPDATE pet_gift_cards SET status = \'sent\'')) {
        const [inviteCode, cardId, ownerId] = params;
        const c = state.cards.find((x) => x.id === cardId && x.owner_id === ownerId && x.status === 'held');
        if (!c) return [{ affectedRows: 0 }];
        c.status = 'sent';
        c.invite_code = inviteCode;
        c.sent_at = new Date();
        return [{ affectedRows: 1 }];
      }
      if (q.startsWith('SELECT id, owner_id, species_id, status FROM pet_gift_cards WHERE id = ?')) {
        const [id] = params;
        const c = state.cards.find((x) => x.id === id);
        return [[c || null]];
      }
      if (q.startsWith('UPDATE pet_gift_cards SET status = \'claimed\'')) {
        const [recipientId, id] = params;
        const c = state.cards.find((x) => x.id === id && (x.status === 'held' || x.status === 'sent'));
        if (!c) return [{ affectedRows: 0 }];
        c.status = 'claimed';
        c.recipient_id = recipientId;
        c.claimed_at = new Date();
        return [{ affectedRows: 1 }];
      }
      if (q.startsWith('SELECT pet_data FROM user_progress WHERE user_id = ?')) {
        const [userId] = params;
        return [[state.progress.get(userId) || null]];
      }
      if (q.startsWith('INSERT INTO user_progress (user_id, pet_data)')) {
        const [userId, petDataJson] = params;
        state.progress.set(userId, { pet_data: petDataJson });
        return [{ affectedRows: 1 }];
      }
      if (q.startsWith('UPDATE invite_claims')) {
        return [{ affectedRows: 1 }];
      }
      if (q.startsWith('SELECT created_at FROM wallet_ledger')) {
        const [userId] = params;
        const rows = state.ledger.filter((l) => l.user_id === userId && l.currency === 'milk' && l.reason === 'lesson_first');
        return [rows];
      }
      return [[]];
    },
  };
  return db;
}

test('GĐ7-1: Mô phỏng 100 000 lượt Gacha ra đúng tỉ lệ 67/22/8/3 và không có pet thiếu ảnh', () => {
  const rng = makeSeededRng(20261129);
  const N = 100_000;
  const counts = { common: 0, rare: 0, epic: 0, limited: 0 };

  for (let i = 0; i < N; i++) {
    const res = rollStandardGachaOutcome({
      ownedPetSpecies: new Set(),
      streakShields: 0,
      unownedRareCosmetics: [{ id: 'bg_sky', name: 'Nền trời' }],
    }, rng);
    counts[res.tier] += 1;
    if (res.rewardType === 'pet') {
      assert.equal(isPetImageComplete(res.rewardId), true);
    }
  }

  assert.ok(Math.abs(counts.common / N - 0.67) < 0.005, `common=${counts.common / N}`);
  assert.ok(Math.abs(counts.rare / N - 0.22) < 0.005, `rare=${counts.rare / N}`);
  assert.ok(Math.abs(counts.epic / N - 0.08) < 0.004, `epic=${counts.epic / N}`);
  assert.ok(Math.abs(counts.limited / N - 0.03) < 0.003, `limited=${counts.limited / N}`);
});

test('GĐ7-2: Bể Hiếm rơi đồ trang trí chưa có, đủ hết fallback 600 Sữa', () => {
  // 0.75 thuộc bậc Rare (0.67..0.89), phần tử thứ 3 của rare options là cosmetic/fallback
  const withCos = rollStandardGachaOutcome({
    unownedRareCosmetics: [{ id: 'bg_forest', name: 'Rừng xanh' }],
  }, () => 0.85);
  assert.equal(withCos.tier, 'rare');
  assert.equal(withCos.rewardType, 'cosmetic');
  assert.equal(withCos.rewardId, 'bg_forest');

  const withoutCos = rollStandardGachaOutcome({
    unownedRareCosmetics: [],
  }, () => 0.85);
  assert.equal(withoutCos.tier, 'rare');
  assert.equal(withoutCos.rewardType, 'milk');
  assert.equal(withoutCos.amount, GACHA_CONFIG.DUPLICATE_COMMON_MILK);
});

test('GĐ7-3: Thẻ tặng pet — giới hạn 3 thẻ/tháng, người mới nhận đúng pet, hết hạn 60 ngày đổi +10 Gem', async () => {
  const db = createInMemoryGiftDb();
  const c1 = await createGiftCard({ ownerId: 1, speciesId: 'draco', db });
  const c2 = await createGiftCard({ ownerId: 1, speciesId: 'draco', db });
  const c3 = await createGiftCard({ ownerId: 1, speciesId: 'draco', db });
  const c4 = await createGiftCard({ ownerId: 1, speciesId: 'draco', db });

  // Gửi tối đa 3 thẻ/tháng
  assert.equal((await reserveGiftCardForInvite({ ownerId: 1, cardId: c1.id, inviteCode: 'INV1', db })).ok, true);
  assert.equal((await reserveGiftCardForInvite({ ownerId: 1, cardId: c2.id, inviteCode: 'INV2', db })).ok, true);
  assert.equal((await reserveGiftCardForInvite({ ownerId: 1, cardId: c3.id, inviteCode: 'INV3', db })).ok, true);
  const blocked = await reserveGiftCardForInvite({ ownerId: 1, cardId: c4.id, inviteCode: 'INV4', db });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 429);

  // Tự nhận thẻ của chính mình -> bị chặn
  const selfClaim = await claimGiftCardForNewUser({ userId: 1, giftCardId: c1.id, inviteCode: 'INV1', db });
  assert.equal(selfClaim.ok, false);

  // Người mới (user 2) nhận thẻ -> nhận đúng pet draco (C1, source = 'gift_card')
  const claimed = await claimGiftCardForNewUser({ userId: 2, giftCardId: c1.id, inviteCode: 'INV1', db });
  assert.equal(claimed.ok, true);
  assert.equal(claimed.speciesId, 'draco');
  assert.equal(claimed.pet.evolution, 0);
  assert.equal(claimed.pet.source, 'gift_card');

  // Nhận lại lần 2 -> 409
  const dupClaim = await claimGiftCardForNewUser({ userId: 3, giftCardId: c1.id, inviteCode: 'INV1', db });
  assert.equal(dupClaim.ok, false);
  assert.equal(dupClaim.status, 409);

  // Thẻ c4 quá hạn 60 ngày -> expired + +10 Gem (gift_card_expired)
  const card4 = db.state.cards.find((x) => x.id === c4.id);
  card4.expires_at = new Date(Date.now() - 1000);
  const expRes = await expireGiftCards({ ownerId: 1, db });
  assert.equal(expRes.expiredCount, 1);
  assert.equal(db.state.ledger.some((l) => l.user_id === 1 && l.currency === 'gem' && l.amount === 10 && l.reason === 'gift_card_expired'), true);
});

test('GĐ7-4: Nguồn vé Gacha miễn phí — nhiệm vụ tuần 5 bài mới (+1 vé, idempotent)', async () => {
  const db = createInMemoryGiftDb();
  const now = new Date('2026-11-29T10:00:00Z');
  for (let i = 0; i < 4; i++) {
    db.state.ledger.push({ user_id: 1, currency: 'milk', amount: 30, reason: 'lesson_first', ref_id: `l${i}`, created_at: now });
  }
  const r4 = await grantWeeklyNewLessonsGachaTicket(1, db, now);
  assert.equal(r4.granted, false);

  db.state.ledger.push({ user_id: 1, currency: 'milk', amount: 30, reason: 'lesson_first', ref_id: 'l4', created_at: now });
  const r5a = await grantWeeklyNewLessonsGachaTicket(1, db, now);
  assert.equal(r5a.granted, true);
  assert.equal(r5a.tickets, 1);

  const r5b = await grantWeeklyNewLessonsGachaTicket(1, db, now);
  assert.equal(r5b.granted, false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getShopCatalog,
  invalidateShopCatalogCache,
  buyCosmetic,
  equipCosmetic,
} from '../utils/cosmetics-manager.js';

function createShopV3MockDb({ items = [], owned = [], milk = 5000, gem = 200 } = {}) {
  const ownedRows = [...owned];
  const ledgerRows = [{ currency: 'milk', total: milk }, { currency: 'gem', total: gem }];
  let petData = {
    activePetId: 'cowdi_1',
    collection: {
      cowdi_1: { instanceId: 'cowdi_1', speciesId: 'cowdi', evolution: 1, cosmetics: {} },
    },
  };

  const exec = async (sql, params = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();
    if (q.startsWith('SELECT * FROM shop_cosmetics')) {
      return [items];
    }
    if (q.startsWith('SELECT cosmetic_id, species_id, stage, offset_x, offset_y, scale FROM aura_species_overrides')) {
      return [[{ cosmetic_id: null, species_id: 'cowdi', stage: 1, offset_x: 0.05, offset_y: -0.02, scale: 1.1 }]];
    }
    if (q.startsWith('SELECT id FROM owned_cosmetics WHERE user_id = ? AND cosmetic_id = ?')) {
      const hit = ownedRows.find((r) => r.cosmetic_id === params[1]);
      return [[hit].filter(Boolean)];
    }
    if (q.startsWith('SELECT cosmetic_id, category, currency, price_paid, acquired_from, created_at FROM owned_cosmetics')) {
      return [ownedRows];
    }
    if (q.startsWith('SELECT oc.cosmetic_id FROM owned_cosmetics')) {
      return [ownedRows];
    }
    if (q.startsWith('SELECT total_xp FROM user_progress')) {
      return [[{ total_xp: milk }]];
    }
    if (q.includes('FROM wallet_ledger') && q.includes('GROUP BY currency')) {
      return [ledgerRows.filter((l) => l.currency !== 'milk')];
    }
    if (q.includes('FROM user_progress') && q.includes('FOR UPDATE')) {
      return [[{ pet_data: JSON.stringify(petData) }]];
    }
    if (q.includes('FROM user_progress') && q.includes('pet_data')) {
      return [[{ streak: 0, skill_xp: '{}', lessons_completed: 0, completed_lessons: '[]', pet_data: JSON.stringify(petData) }]];
    }
    if (q.startsWith('INSERT INTO wallet_ledger')) {
      const [, curr, amt] = params;
      const row = ledgerRows.find((l) => l.currency === curr);
      if (row) row.total += Number(amt);
      else ledgerRows.push({ currency: curr, total: Number(amt) });
      return [{ insertId: 1 }];
    }
    if (q.startsWith('INSERT INTO owned_cosmetics')) {
      ownedRows.push({ cosmetic_id: params[1], category: params[2], currency: params[3], price_paid: params[4] });
      return [{ insertId: 1 }];
    }
    if (q.startsWith('INSERT INTO user_progress (user_id, pet_data)')) {
      petData = JSON.parse(params[1]);
      return [{ affectedRows: 1 }];
    }
    return [[]];
  };

  return {
    execute: exec,
    async getConnection() {
      return {
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},
        execute: exec,
      };
    },
    getLedger: () => ledgerRows,
  };
}

test('Shop v3-1: getShopCatalog đọc từ DB + auraOverrides và fallback an toàn khi DB lỗi', async () => {
  invalidateShopCatalogCache();
  const db = createShopV3MockDb({
    items: [
      { id: 'room_custom', category: 'room', name: 'Nền Mới', rarity: 'epic', currency: 'gem', price: 45, is_active: 1, sort_order: 1 },
      { id: 'room_hidden', category: 'room', name: 'Nền Ẩn', rarity: 'common', currency: 'milk', price: 800, is_active: 0, sort_order: 2 },
    ],
  });

  const activeOnly = await getShopCatalog({ includeInactive: false }, db);
  assert.equal(activeOnly.backgrounds.some((b) => b.id === 'room_custom'), true);
  assert.equal(activeOnly.backgrounds.some((b) => b.id === 'room_hidden'), false);
  assert.deepEqual(activeOnly.auraOverrides['*:cowdi:1'], { offsetX: 0.05, offsetY: -0.02, scale: 1.1 });

  const brokenDb = { async execute() { throw new Error('DB down'); } };
  const fallback = await getShopCatalog({ includeInactive: false }, brokenDb);
  assert.ok(fallback.backgrounds.length >= 10);
});

test('Shop v3-2: buyCosmetic lấy giá từ DB (không tin client), chặn món is_active=0 nhưng người đã mua vẫn mặc được', async () => {
  const db = createShopV3MockDb({
    items: [
      { id: 'room_custom', category: 'room', name: 'Nền Mới', rarity: 'epic', currency: 'gem', price: 40, is_active: 1, sort_order: 1 },
      { id: 'room_hidden', category: 'room', name: 'Nền Ẩn', rarity: 'common', currency: 'milk', price: 800, is_active: 0, sort_order: 2 },
    ],
    owned: [{ cosmetic_id: 'room_hidden', category: 'room', currency: 'milk', price_paid: 800 }],
    gem: 100,
  });

  const buyRes = await buyCosmetic(1, 'room_custom', {}, db);
  assert.equal(buyRes.ok, true, buyRes.error);
  assert.equal(buyRes.pricePaid, 40);
  assert.equal(buyRes.currency, 'gem');

  const buyHidden = await buyCosmetic(1, 'room_hidden', {}, db);
  assert.equal(buyHidden.ok, false);
  assert.match(buyHidden.error, /ngừng bán|ẩn/i);

  const equipHidden = await equipCosmetic(1, 'cowdi_1', 'room', 'room_hidden', db);
  assert.equal(equipHidden.ok, true, equipHidden.error);
  assert.equal(equipHidden.cosmeticId, 'room_hidden');
});

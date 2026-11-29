// ============================================================
// Runner Migration & Seed: Cửa hàng v3 (shop_cosmetics + aura_species_overrides)
// Chạy: node scripts/run-v3-shop-catalog-migration.js
// ============================================================

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../server/config/database.js';
import {
  ALL_COSMETIC_ITEMS,
  DEFAULT_AURA_SPECIES_OVERRIDES,
} from '../shared/cosmetics-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlPath = path.resolve(__dirname, '../server/db/migrate-v3-shop-catalog.sql');

async function run() {
  console.log('--- Bắt đầu Migration & Seed Cửa hàng v3 ---');
  const rawSql = await fs.readFile(sqlPath, 'utf8');
  const cleanedSql = rawSql.replace(/^\s*--.*$/gm, '');
  const statements = cleanedSql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    await pool.query(stmt);
  }
  console.log('✓ Đã đảm bảo 2 bảng shop_cosmetics & aura_species_overrides.');

  // Seed toàn bộ danh mục từ shared/cosmetics-data.js (INSERT IGNORE để không ghi đè chỉnh sửa của Admin)
  let seeded = 0;
  for (let i = 0; i < ALL_COSMETIC_ITEMS.length; i++) {
    const item = ALL_COSMETIC_ITEMS[i];
    const currency = item.rarity === 'achievement'
      ? 'free'
      : item.rarity === 'season'
        ? 'season'
        : (item.priceGem > 0 ? 'gem' : 'milk');
    const price = currency === 'gem' ? (item.priceGem || 0) : (item.priceMilk || 0);
    const [res] = await pool.execute(
      `INSERT IGNORE INTO shop_cosmetics
         (id, category, name, rarity, theme, element, currency, price,
          unlock_rule, bg_style, image_url, emoji, description, note, aura_json,
          sort_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [
        item.id,
        item.category,
        item.name,
        item.rarity || 'common',
        item.theme || null,
        item.element || null,
        currency,
        price,
        item.unlockCondition ? JSON.stringify(item.unlockCondition) : null,
        item.bgStyle || null,
        item.bgImage || item.imageUrl || null,
        item.emoji || null,
        item.description || null,
        item.note || null,
        item.aura ? JSON.stringify(item.aura) : null,
        i + 1,
      ]
    );
    if (res.affectedRows > 0) seeded += 1;
  }

  // Seed mặc định aura_species_overrides (cosmetic_id = NULL)
  for (const [speciesId, stages] of Object.entries(DEFAULT_AURA_SPECIES_OVERRIDES || {})) {
    for (const [stageStr, ov] of Object.entries(stages || {})) {
      const stage = Number(stageStr) || 0;
      const [[exists]] = await pool.execute(
        'SELECT id FROM aura_species_overrides WHERE cosmetic_id IS NULL AND species_id = ? AND stage = ?',
        [speciesId, stage]
      );
      if (!exists) {
        await pool.execute(
          `INSERT INTO aura_species_overrides (cosmetic_id, species_id, stage, offset_x, offset_y, scale, updated_at)
           VALUES (NULL, ?, ?, ?, ?, ?, NOW())`,
          [speciesId, stage, ov.offsetX ?? 0, ov.offsetY ?? 0, ov.scale ?? 1]
        );
      }
    }
  }

  console.log(`✓ Đã seed ${seeded} vật phẩm mới (tổng danh mục mẫu: ${ALL_COSMETIC_ITEMS.length}).`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Migration v3 shop catalog lỗi:', err);
  process.exit(1);
});

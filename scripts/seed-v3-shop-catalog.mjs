// ============================================================
// Seed danh mục Cửa hàng v3 từ shared/cosmetics-data.js vào DB (INSERT IGNORE)
// Chạy: node scripts/seed-v3-shop-catalog.mjs
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../server/config/database.js';
import { ALL_COSMETIC_ITEMS, DEFAULT_AURA_SPECIES_OVERRIDES } from '../shared/cosmetics-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(__dirname, '../server/db/migrate-v3-shop-catalog.sql');

async function main() {
  console.log('--- Bắt đầu Migration & Seed Cửa hàng v3 ---');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  for (const stmt of sql.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) {
    await pool.query(stmt);
  }
  console.log('✓ Đã đảm bảo bảng shop_cosmetics & aura_species_overrides.');

  let inserted = 0;
  for (let i = 0; i < ALL_COSMETIC_ITEMS.length; i++) {
    const item = ALL_COSMETIC_ITEMS[i];
    const currency = item.rarity === 'achievement'
      ? 'free'
      : item.rarity === 'season'
        ? 'season'
        : (item.priceGem > 0 ? 'gem' : 'milk');
    const price = currency === 'gem' ? (item.priceGem || 0) : (currency === 'milk' ? (item.priceMilk || 0) : 0);

    const [res] = await pool.execute(
      `INSERT IGNORE INTO shop_cosmetics
         (id, category, name, rarity, currency, price, theme, description, note, unlock_rule, bg_style, image_url, emoji, aura_json, sort_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
      [
        item.id,
        item.category,
        item.name,
        item.rarity,
        currency,
        price,
        item.theme || null,
        item.description || null,
        item.note || null,
        item.unlockCondition ? JSON.stringify(item.unlockCondition) : null,
        item.bgStyle || null,
        item.bgImage || item.aura?.image || null,
        item.emoji || null,
        item.aura ? JSON.stringify(item.aura) : null,
        i + 1,
      ]
    );
    if (res.affectedRows > 0) inserted += 1;
  }

  for (const [speciesId, stages] of Object.entries(DEFAULT_AURA_SPECIES_OVERRIDES)) {
    for (const [stageStr, ov] of Object.entries(stages)) {
      await pool.execute(
        `INSERT IGNORE INTO aura_species_overrides (cosmetic_id, species_id, stage, offset_x, offset_y, scale, updated_at)
         VALUES (NULL, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
        [speciesId, Number(stageStr) || 0, ov.offsetX ?? 0, ov.offsetY ?? 0, ov.scale ?? 1]
      );
    }
  }

  console.log(`✓ Đã seed ${inserted} món mới (tổng danh mục tĩnh: ${ALL_COSMETIC_ITEMS.length}).`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Lỗi migration/seed Cửa hàng v3:', err);
  process.exit(1);
});

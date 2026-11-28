-- ============================================================
--  Cowdi English – Kinh tế & Đấu trường P0 (GĐ5b)
--  Idempotent — chạy lại an toàn, tương thích MySQL 5.6+.
--  1. Bảo toàn số dư Sữa hiện có của người dùng vào wallet_ledger ('migration_p0')
--  2. Đồng bộ total_xp = tổng các dòng milk dương trong wallet_ledger
-- ============================================================

-- Ghi 1 dòng migration_p0 = total_xp hiện có cho mỗi user chưa có dòng migration_p0,
-- để tổng dòng milk dương = total_xp_cũ + milk_dương_cũ, bảo toàn số dư getWallet() không giảm.
INSERT IGNORE INTO wallet_ledger (user_id, currency, amount, reason, ref_id)
SELECT
  user_id,
  'milk',
  CAST(total_xp AS SIGNED),
  'migration_p0',
  'p0_baseline'
FROM user_progress
WHERE CAST(total_xp AS SIGNED) > 0;

-- Đồng bộ user_progress.total_xp = tổng các dòng milk dương trong wallet_ledger
UPDATE user_progress up
JOIN (
  SELECT user_id, SUM(amount) AS pos_milk
  FROM wallet_ledger
  WHERE currency = 'milk' AND amount > 0
  GROUP BY user_id
) pos ON pos.user_id = up.user_id
SET up.total_xp = pos.pos_milk;

// ============================================================
// Cowdi English — Engine Cuộc đua song song cho Mini Games (Race Model)
// Hàm thuần & tất định: dùng chung giữa client, server và script hiệu chỉnh.
// ============================================================

import { createRng } from './battle-engine.js';

/**
 * Mô phỏng ván đấu Mini Games theo thời gian thực giữa người chơi và Bản sao.
 *
 * Luật:
 * - Mỗi bên bắt đầu với 100 HP.
 * - Mỗi sự kiện gây sát thương lấy 16–20 HP từ createRng(seed).
 * - Người chơi đúng → Bản sao mất máu; Người chơi sai → Người chơi mất máu.
 * - Bản sao đúng → Người chơi mất máu; Bản sao sai → Vấp nhẹ (không mất máu).
 * - Kết thúc khi một bên về 0 HP hoặc đến `endAtMs` (nếu có).
 *
 * @param {object} params
 * @param {Array<{atMs:number, correct:boolean}>} [params.playerEvents]
 * @param {Array<{atMs:number, correct:boolean}>} [params.copyEvents]
 * @param {string|number} [params.seed]
 * @param {number|null} [params.endAtMs]
 * @returns {{
 *   winner: 'player'|'copy'|'draw',
 *   playerHp: number,
 *   copyHp: number,
 *   playerCorrect: number,
 *   copyCorrect: number,
 *   timeline: Array<{atMs:number, side:'player'|'copy', correct:boolean, dmg:number, playerHp:number, copyHp:number}>
 * }}
 */
export function simulateRace({
  playerEvents = [],
  copyEvents = [],
  seed = 'minigame',
  endAtMs = null,
} = {}) {
  const rng = createRng(String(seed));
  const limitMs = endAtMs != null && Number.isFinite(Number(endAtMs))
    ? Math.max(0, Number(endAtMs))
    : Infinity;

  const merged = [];
  let seq = 0;

  for (const ev of playerEvents || []) {
    const atMs = Math.max(0, Math.round(Number(ev?.atMs) || 0));
    if (atMs > limitMs) continue;
    merged.push({
      atMs,
      side: 'player',
      correct: Boolean(ev?.correct),
      seq: seq++,
    });
  }
  for (const ev of copyEvents || []) {
    const atMs = Math.max(0, Math.round(Number(ev?.atMs) || 0));
    if (atMs > limitMs) continue;
    merged.push({
      atMs,
      side: 'copy',
      correct: Boolean(ev?.correct),
      seq: seq++,
    });
  }

  // Sắp xếp ổn định theo thời điểm atMs; bằng nhau ưu tiên player trước copy rồi thứ tự gốc
  merged.sort((a, b) => {
    if (a.atMs !== b.atMs) return a.atMs - b.atMs;
    if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
    return a.seq - b.seq;
  });

  let playerHp = 100;
  let copyHp = 100;
  let playerCorrect = 0;
  let copyCorrect = 0;
  const timeline = [];

  for (const ev of merged) {
    if (playerHp <= 0 || copyHp <= 0) break;

    let dmg = 0;
    if (ev.side === 'player') {
      dmg = 16 + Math.floor(rng() * 5); // 16-20 dmg
      if (ev.correct) {
        playerCorrect += 1;
        copyHp = Math.max(0, copyHp - dmg);
      } else {
        playerHp = Math.max(0, playerHp - dmg);
      }
    } else if (ev.correct) {
      dmg = 16 + Math.floor(rng() * 5); // 16-20 dmg
      copyCorrect += 1;
      playerHp = Math.max(0, playerHp - dmg);
    }

    timeline.push({
      atMs: ev.atMs,
      side: ev.side,
      correct: ev.correct,
      dmg,
      playerHp,
      copyHp,
    });
  }

  let winner = 'draw';
  if (copyHp <= 0 && playerHp > 0) {
    winner = 'player';
  } else if (playerHp <= 0 && copyHp > 0) {
    winner = 'copy';
  } else if (playerHp !== copyHp) {
    winner = playerHp > copyHp ? 'player' : 'copy';
  } else if (playerCorrect !== copyCorrect) {
    winner = playerCorrect > copyCorrect ? 'player' : 'copy';
  }

  return {
    winner,
    playerHp,
    copyHp,
    playerCorrect,
    copyCorrect,
    timeline,
  };
}

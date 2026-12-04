// ============================================================
// Cowdi English — Script hiệu chỉnh Mini Games Friend Copy
// Chạy: node server/scripts/minigame-copy-calibration.js
// Kiểm chứng với r = 0.5, 1, 1.5, 2, 3 cho cả 6 mini games (3.000 mô phỏng/điểm).
// ============================================================

import { performance } from 'node:perf_hooks';
import { MINIGAME_COPY } from '../../shared/game-config.js';
import { createRng } from '../../shared/battle-engine.js';
import { simulateRace } from '../../shared/minigame-race.js';
import {
  computeCopyProfile,
  clearCopyProfileCache,
  generateTimedEvents,
} from '../utils/minigame-copy.js';

const RATIOS = [0.5, 1, 1.5, 2, 3];
const VERIFY_RUNS = 3000;
const GAMMA = MINIGAME_COPY.PRESSURE;

function targetFromRatio(r) {
  return Math.min(MINIGAME_COPY.P_MAX, Math.max(MINIGAME_COPY.P_MIN, 1 / (1 + Math.pow(r, GAMMA))));
}

function verifyWinRate({ pMe, tMe, pCopy, tCopy, gameId, r }) {
  let wins = 0;
  for (let i = 0; i < VERIFY_RUNS; i++) {
    const seed = `verify:${gameId}:${r}:${i}`;
    const playerEvents = generateTimedEvents({
      p: pMe,
      t: tMe,
      rng: createRng(`${seed}:p`),
      maxCount: 28,
    });
    const copyEvents = generateTimedEvents({
      p: pCopy,
      t: tCopy,
      rng: createRng(`${seed}:c`),
      maxCount: 28,
    });
    const res = simulateRace({ playerEvents, copyEvents, seed: `${seed}:race` });
    if (res.winner === 'player') wins += 1;
    else if (res.winner === 'draw') wins += 0.5;
  }
  return wins / VERIFY_RUNS;
}

clearCopyProfileCache();
let maxStartMs = 0;
let allPassed = true;

console.log('gameId           | r   | P_target | x      | p_copy | t_copy | verifyWin | startMs');
console.log('-----------------|-----|----------|--------|--------|--------|-----------|--------');

for (const [gameId, def] of Object.entries(MINIGAME_COPY.DEFAULTS)) {
  for (const r of RATIOS) {
    clearCopyProfileCache();
    const pTarget = targetFromRatio(r);
    const t0 = performance.now();
    const prof = computeCopyProfile({
      pMe: def.p,
      tMe: def.t,
      pTarget,
      gameId,
      seed: `cal:${gameId}:${r}`,
    });
    const startMs = performance.now() - t0;
    if (startMs > maxStartMs) maxStartMs = startMs;

    const verifyRate = verifyWinRate({
      pMe: def.p,
      tMe: def.t,
      pCopy: prof.pCopy,
      tCopy: prof.tCopy,
      gameId,
      r,
    });

    if (r === 1 && (verifyRate < 0.47 || verifyRate > 0.53)) allPassed = false;
    if (r === 2 && (verifyRate < 0.17 || verifyRate > 0.23)) allPassed = false;

    console.log(
      `${gameId.padEnd(16)} | ${String(r).padEnd(3)} | ${(pTarget * 100).toFixed(1).padStart(7)}% | ` +
      `${prof.x.toFixed(4)} | ${(prof.pCopy * 100).toFixed(1).padStart(5)}% | ${String(prof.tCopy).padStart(6)} | ` +
      `${(verifyRate * 100).toFixed(1).padStart(8)}% | ${startMs.toFixed(1).padStart(6)}ms`
    );
  }
}

console.log(`\nMax uncached computeCopyProfile latency: ${maxStartMs.toFixed(2)}ms`);
console.log(`Calibration acceptance (r=1 in 47-53%, r=2 in 17-23%): ${allPassed ? 'PASS' : 'CHECK'}`);
if (!allPassed) process.exitCode = 1;

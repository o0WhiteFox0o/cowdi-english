import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getOrCreateLessonAttempt,
  updateLessonAttempt,
  getLatestCompletedAttempt,
} from './lesson-attempts-manager.js';

function createFakePool() {
  const rows = [];
  let nextId = 1;
  return {
    rows,
    async query(sql, params = []) {
      const s = sql.trim();
      if (s.startsWith('CREATE TABLE')) return [[]];
      if (s.includes("WHERE user_id = ? AND lesson_id = ? AND status = 'open'") && s.startsWith('SELECT')) {
        const [uid, lid] = params;
        const found = rows.filter((r) => r.user_id === uid && r.lesson_id === lid && r.status === 'open').sort((a, b) => b.id - a.id);
        return [found.slice(0, 1)];
      }
      if (s.includes("SET status = 'abandoned'")) {
        const [uid, lid] = params;
        for (const r of rows) {
          if (r.user_id === uid && r.lesson_id === lid && r.status === 'open') r.status = 'abandoned';
        }
        return [{ affectedRows: 1 }];
      }
      if (s.includes('COALESCE(MAX(attempt_no), 0)')) {
        const [uid, lid] = params;
        const max = rows.filter((r) => r.user_id === uid && r.lesson_id === lid).reduce((m, r) => Math.max(m, r.attempt_no), 0);
        return [[{ max_no: max }]];
      }
      if (s.startsWith('INSERT INTO lesson_attempts')) {
        const [user_id, lesson_id, attempt_no, seed, mix_json] = params;
        const row = {
          id: nextId++,
          user_id,
          lesson_id,
          attempt_no,
          seed,
          mix_json,
          current_index: 0,
          results_json: '[]',
          status: 'open',
          updated_at: new Date().toISOString(),
        };
        rows.push(row);
        return [{ insertId: row.id }];
      }
      if (s.includes('WHERE id = ? AND user_id = ?') && s.startsWith('SELECT')) {
        const [id, uid] = params;
        return [rows.filter((r) => r.id === id && r.user_id === uid)];
      }
      if (s.startsWith('UPDATE lesson_attempts') && s.includes('WHERE id = ? AND user_id = ?')) {
        const [current_index, results_json, status, id, uid] = params;
        const r = rows.find((x) => x.id === id && x.user_id === uid);
        if (r) {
          r.current_index = current_index;
          r.results_json = results_json;
          r.status = status;
        }
        return [{ affectedRows: r ? 1 : 0 }];
      }
      if (s.includes("status = 'completed'") && s.startsWith('SELECT')) {
        const [uid, lid] = params;
        const found = rows.filter((r) => r.user_id === uid && r.lesson_id === lid && r.status === 'completed').sort((a, b) => b.id - a.id);
        return [found.slice(0, 1)];
      }
      throw new Error(`Unexpected SQL: ${s}`);
    },
  };
}

test('lesson_attempts: tạo mới, đồng bộ giữa 2 máy (M2), hoàn thành và học lại lượt 2 (M4)', async () => {
  const pool = createFakePool();
  const mix1 = {
    screens: [
      { slot: 'intro', code: 'F-01', level: 'friendly' },
      { slot: 'listen', code: 'F-03', level: 'friendly' },
      { slot: 'boss', code: 'F-06', level: 'friendly' },
    ],
    order: ['intro', 'listen', 'boss'],
    skipped: [],
  };

  // Android tạo lượt 1
  const a1 = await getOrCreateLessonAttempt(pool, { userId: 42, lessonId: 'b-u1-1', mix: mix1 });
  assert.equal(a1.attemptNo, 1);
  assert.equal(a1.currentIndex, 0);
  assert.equal(a1.mix.screens.length, 3);

  // Android học qua màn 1 → PATCH currentIndex = 1
  const u1 = await updateLessonAttempt(pool, {
    userId: 42,
    attemptId: a1.attemptId,
    currentIndex: 1,
    results: [{ code: 'F-01', slot: 'intro', total: 5, firstTryCorrect: 5 }],
  });
  assert.equal(u1.currentIndex, 1);

  // iPhone mở cùng bài → nhận nguyên lượt đang mở ở màn 1 (M2)
  const fromIos = await getOrCreateLessonAttempt(pool, { userId: 42, lessonId: 'b-u1-1', mix: mix1 });
  assert.equal(fromIos.attemptId, a1.attemptId);
  assert.equal(fromIos.currentIndex, 1);
  assert.equal(fromIos.results.length, 1);

  // Hoàn thành bài
  await updateLessonAttempt(pool, {
    userId: 42,
    attemptId: a1.attemptId,
    currentIndex: 3,
    results: [{ code: 'F-01', slot: 'intro', total: 5, firstTryCorrect: 5 }],
    status: 'completed',
  });
  const latest = await getLatestCompletedAttempt(pool, { userId: 42, lessonId: 'b-u1-1' });
  assert.equal(latest.attemptId, a1.attemptId);
  assert.equal(latest.status, 'completed');

  // Bấm "Học lại cả bài" (fresh: true) → lượt 2 với seed mới (M4)
  const a2 = await getOrCreateLessonAttempt(pool, { userId: 42, lessonId: 'b-u1-1', fresh: true, mix: mix1 });
  assert.equal(a2.attemptNo, 2);
  assert.notEqual(a2.seed, a1.seed);
  assert.equal(a2.currentIndex, 0);
});

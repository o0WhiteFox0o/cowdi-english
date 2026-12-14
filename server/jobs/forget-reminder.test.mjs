// Unit test cho điều kiện forget-reminder v5.0 (§1.5):
// Chỉ đếm từ Có thể quên (mayForget === true), ngưỡng >= 1 từ, bỏ hẳn luật 14 ngày.
// Chạy: node --test server/jobs/forget-reminder.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateForgetReminder, buildForgetReminderPayload, MIN_MAY_FORGET_WORDS } from './forget-reminder.js';

describe('forget-reminder job (v5.0)', () => {
  it('Gửi khi có >= 1 từ Có thể quên (mayForget === true); bỏ qua từ Đã nhớ và từ lâu không gặp', () => {
    assert.equal(MIN_MAY_FORGET_WORDS, 1);
    const nb = {
      entries: {
        w1: { word: 'a', meaning: '1', firstSeenDay: '2026-10-01', lastSeenDay: '2026-11-01', seenCount: 3, correctCount: 0, mayForget: false }, // Đã nhớ
        w2: { word: 'b', meaning: '2', firstSeenDay: '2026-10-01', lastSeenDay: '2026-10-05', seenCount: 2, correctCount: 0, mayForget: false }, // 60 ngày không gặp -> KHÔNG nhắc
        w3: { word: 'c', meaning: '3', firstSeenDay: '2026-11-25', lastSeenDay: '2026-12-04', seenCount: 1, correctCount: 0, mayForget: true },  // làm sai khi ôn -> tính
      },
    };

    const res = evaluateForgetReminder(JSON.stringify(nb), '2026-12-05');
    assert.equal(res.count, 1);
    assert.equal(res.shouldSend, true);

    const payload = buildForgetReminderPayload({ petName: 'Cowdi', count: res.count, icon: '/icon.png' });
    assert.equal(payload.url, '/notebook');
    assert.equal(payload.body, 'Có 1 từ bạn làm chưa đúng. Bạn hãy ôn lại cùng Cowdi.');
  });

  it('Không gửi khi không có từ Có thể quên nào (kể cả có từ 60 ngày chưa gặp)', () => {
    const nb = {
      entries: {
        w1: { word: 'a', meaning: '1', firstSeenDay: '2026-10-01', lastSeenDay: '2026-10-01', seenCount: 2, correctCount: 0, mayForget: false },
        w2: { word: 'b', meaning: '2', firstSeenDay: '2026-10-01', lastSeenDay: '2026-10-01', seenCount: 3, correctCount: 2, mayForget: false },
      },
    };
    const res = evaluateForgetReminder(nb, '2026-12-05');
    assert.equal(res.count, 0);
    assert.equal(res.shouldSend, false);
  });
});

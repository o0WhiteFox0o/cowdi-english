// Unit test cho điều kiện forget-reminder v3.2 (chỉ nhắc từ Đã gặp >= 14 ngày; Đã nhớ không bao giờ bị nhắc).
// Chạy: node --test server/jobs/forget-reminder.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateForgetReminder, buildForgetReminderPayload } from './forget-reminder.js';

describe('forget-reminder job (v3.2)', () => {
  it('Chỉ đếm từ Đã gặp có lastSeenDay >= 14 ngày; bỏ qua từ Đã nhớ dù rất lâu chưa ôn', () => {
    const nb = {
      entries: {
        w1: { word: 'a', meaning: '1', firstSeenDay: '2026-10-01', lastSeenDay: '2026-11-01', seenCount: 5, correctCount: 0 }, // Đã nhớ -> không nhắc
        w2: { word: 'b', meaning: '2', firstSeenDay: '2026-10-01', lastSeenDay: '2026-11-01', seenCount: 1, correctCount: 2 }, // Đã nhớ -> không nhắc
        w3: { word: 'c', meaning: '3', firstSeenDay: '2026-11-25', lastSeenDay: '2026-11-25', seenCount: 2, correctCount: 0 }, // mới 10 ngày -> không nhắc
        w4: { word: 'd', meaning: '4', firstSeenDay: '2026-11-10', lastSeenDay: '2026-11-10', seenCount: 2, correctCount: 0 }, // Đã gặp >= 14 ngày -> tính
        w5: { word: 'e', meaning: '5', firstSeenDay: '2026-11-15', lastSeenDay: '2026-11-15', seenCount: 1, correctCount: 1 }, // Đã gặp >= 14 ngày -> tính
        w6: { word: 'f', meaning: '6', firstSeenDay: '2026-11-21', lastSeenDay: '2026-11-21', seenCount: 3, correctCount: 0 }, // Đã gặp đúng 14 ngày -> tính
      },
    };

    const res = evaluateForgetReminder(JSON.stringify(nb), '2026-12-05');
    assert.equal(res.count, 3);
    assert.equal(res.shouldSend, true);

    const payload = buildForgetReminderPayload({ petName: 'Cowdi', count: res.count, icon: '/icon.png' });
    assert.equal(payload.url, '/notebook');
    assert.ok(payload.body.includes('3 từ'));
  });

  it('Không gửi khi dưới ngưỡng 3 từ Có thể quên', () => {
    const nb = {
      entries: {
        w1: { word: 'a', meaning: '1', firstSeenDay: '2026-11-01', lastSeenDay: '2026-11-01', seenCount: 2, correctCount: 0 },
        w2: { word: 'b', meaning: '2', firstSeenDay: '2026-11-01', lastSeenDay: '2026-11-01', seenCount: 5, correctCount: 2 },
      },
    };
    const res = evaluateForgetReminder(nb, '2026-12-05');
    assert.equal(res.count, 1);
    assert.equal(res.shouldSend, false);
  });
});

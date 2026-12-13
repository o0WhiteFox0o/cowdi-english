// Unit test cho PR 2 — Sổ tay từ v5.0 (§3.1, §3.3, §3.4 & §7 mục 11, 12, 14)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getWordImage } from './wordImage.js';
import { getWordDetail, groupNotebookEntriesV5, searchNotebookEntries } from './wordDetail.js';

describe('Sổ tay từ v5.0 PR 2 — wordImage, wordDetail, search & grouping', () => {
  it('§7.11: Từ có hasArt trả tranh thẻ; từ không có tranh (dù có emoji) trả ô chữ, KHÔNG trả emoji', () => {
    const imgCard = getWordImage('hello');
    assert.equal(imgCard.kind, 'card');
    assert.ok(imgCard.src.startsWith('/cards/') && imgCard.src.endsWith('@sm.webp'));

    const imgLarge = getWordImage('hello', { size: 'lg' });
    assert.equal(imgLarge.kind, 'card');
    assert.ok(imgLarge.src.endsWith('.webp') && !imgLarge.src.endsWith('@sm.webp'));

    // Từ giả chỉ có emoji trong wordMap → phải trả kind: 'letter', không dùng emoji
    const imgFallback = getWordImage('zylophone_fake', {
      wordMap: { zylophone_fake: { word: 'zylophone_fake', illustration: '🎵' } },
    });
    assert.equal(imgFallback.kind, 'letter');
    assert.equal(imgFallback.letter, 'Z');

    // Từ có đường dẫn ảnh thật → trả kind: 'illustration'
    const imgIllus = getWordImage('custom_pic', {
      wordMap: { custom_pic: { word: 'custom_pic', illustration: '/image/words/custom.webp' } },
    });
    assert.equal(imgIllus.kind, 'illustration');
    assert.equal(imgIllus.src, '/image/words/custom.webp');
  });

  it('§7.12: Mỗi từ chỉ xuất hiện ở ĐÚNG MỘT nhóm theo thứ tự ưu tiên (Có thể quên > Sách > Bậc > Chưa xếp)', () => {
    const entries = [
      { word: 'tiger', meaning: 'con hổ', seenCount: 1, correctCount: 0, mayForget: true, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-10' },
      { word: 'dog', meaning: 'con chó', seenCount: 3, correctCount: 0, mayForget: false, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-10' },
      { word: 'hello', meaning: 'xin chào', seenCount: 3, correctCount: 0, mayForget: false, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-10' },
      { word: 'quantum_zzz', meaning: 'lượng tử', seenCount: 1, correctCount: 0, mayForget: false, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-10' },
    ];
    const bookPages = [
      { id: 'book-u5', title: 'Tiếng Anh 3 · Unit 5', updatedAt: '2026-12-12T10:00:00Z', words: ['tiger', 'dog'] },
    ];
    const groups = groupNotebookEntriesV5(entries, { bookPages });

    const seenKeys = [];
    for (const g of groups) {
      for (const it of g.items) seenKeys.push(it.word.toLowerCase());
    }
    assert.equal(seenKeys.length, new Set(seenKeys).size, 'Không từ nào được lặp ở 2 nhóm');
    assert.equal(groups[0].id, 'may_forget');
    assert.deepEqual(groups[0].items.map((x) => x.word), ['tiger']);
    assert.equal(groups[1].id, 'book:book-u5');
    assert.deepEqual(groups[1].items.map((x) => x.word), ['dog']);
    assert.ok(groups.some((g) => g.id === 'tier:1' && g.items.some((x) => x.word === 'hello')));
    assert.ok(groups.some((g) => g.id === 'untiered' && g.items.some((x) => x.word === 'quantum_zzz')));
  });

  it('§7.14: Tìm kiếm không dấu ("con ho" → tiger) và khớp đầu từ trước ("ti" → tiger trước practice)', () => {
    const entries = [
      { word: 'practice', meaning: 'luyện tập', seenCount: 1, correctCount: 0, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-01' },
      { word: 'tiger', meaning: 'con hổ', seenCount: 1, correctCount: 0, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-01' },
      { word: 'apple', meaning: 'quả táo', seenCount: 1, correctCount: 0, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-01' },
    ];
    const byVi = searchNotebookEntries(entries, 'con ho');
    assert.equal(byVi.length, 1);
    assert.equal(byVi[0].word, 'tiger');

    const byPrefix = searchNotebookEntries(entries, 'ti');
    assert.equal(byPrefix.length, 2);
    assert.equal(byPrefix[0].word, 'tiger');
    assert.equal(byPrefix[1].word, 'practice');
  });

  it('§3.4: getWordDetail ưu tiên nghĩa Cowdi và gom đủ thông tin web / book', () => {
    const detail = getWordDetail('hello', {
      savedWeb: [{ word: 'hello', meaningVi: 'lời chào web', sourceDomain: 'bbc.com', contextSentence: 'Say hello to everyone.' }],
      bookPages: [{ id: 'book-u1', title: 'Unit 1', words: ['hello'] }],
    });
    assert.equal(detail.word.toLowerCase(), 'hello');
    assert.ok(detail.meaning.length > 0);
    assert.equal(detail.tier, 1);
    assert.equal(detail.web?.domain, 'bbc.com');
    assert.equal(detail.book?.title, 'Unit 1');
  });
});

// src/features/notebook/wordDetail.js — Chi tiết từ, tìm kiếm không dấu & gom nhóm bìa sổ v5.0 (§3.1, §3.4)

import {
  isWordMayForget,
  isWordRemembered,
  normalizeEntry,
  normalizeWordKey,
} from '../../../shared/notebook-core.js';
import { TIERS, wordTier } from '../../../shared/word-tier.js';
import { getCowdiWordMap } from './wordMapHelper.js';

export function stripVietnameseAccents(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * §3.4: Lấy dữ liệu chi tiết đầy đủ cho Thẻ từ (WordDetailSheet).
 */
export function getWordDetail(rawKey, { savedWeb = [], bookPages = [], entry = null, wordMap = null } = {}) {
  const key = normalizeWordKey(rawKey);
  const map = wordMap || getCowdiWordMap();
  const cowdi = map[key] || map[rawKey] || null;

  const webRec = Array.isArray(savedWeb)
    ? savedWeb.find((w) => normalizeWordKey(w?.word) === key) || null
    : (savedWeb && typeof savedWeb === 'object' ? savedWeb[key] || null : null);

  let book = null;
  if (Array.isArray(bookPages)) {
    for (const page of bookPages) {
      if (Array.isArray(page?.words) && page.words.some((w) => normalizeWordKey(w) === key)) {
        book = { pageId: page.id, title: page.title };
        break;
      }
    }
  }

  const word = cowdi?.word || entry?.word || webRec?.word || String(rawKey || '').trim();
  const meaning = cowdi?.meaning || entry?.meaning || webRec?.meaningVi || webRec?.meaning || '';
  const altMeanings = [...(cowdi?.altMeanings || [])];
  const webMeaning = String(webRec?.meaningVi || webRec?.meaning || '').trim();
  if (webMeaning && webMeaning !== meaning && !altMeanings.includes(webMeaning)) {
    altMeanings.push(webMeaning);
  }

  const examples = [...(cowdi?.examples || [])];
  const webContext = String(webRec?.contextSentence || webRec?.context_sentence || '').trim();
  if (!examples.length && webContext) {
    examples.push({ en: webContext, vi: '' });
  }

  const lessons = (cowdi?.lessonIds || []).slice(0, 3).map((id, idx) => ({
    id,
    title: cowdi?.lessonTitles?.[idx] || id,
  }));

  const tierInfo = wordTier(key);

  return {
    key,
    word,
    phonetic: cowdi?.phonetic || webRec?.phonetic || '',
    meaning,
    altMeanings,
    examples,
    memoryTip: cowdi?.memoryTip || '',
    related: cowdi?.related || [],
    tier: tierInfo.tier,
    cefr: tierInfo.cefr,
    lessons,
    web: webRec
      ? {
          domain: webRec.sourceDomain || webRec.source_domain || webRec.domain || '',
          context: webContext,
          detail: webRec.detail || null,
        }
      : null,
    book,
  };
}

/**
 * §3.1 & §7.14: Tìm kiếm tiếng Anh hoặc tiếng Việt không dấu, khớp đầu từ trước.
 */
export function searchNotebookEntries(entriesList, query, wordMap = null) {
  const q = stripVietnameseAccents(query);
  if (!q) return entriesList;
  const map = wordMap || getCowdiWordMap();
  const scored = [];

  for (const raw of entriesList || []) {
    const e = normalizeEntry(raw);
    if (!e) continue;
    const key = normalizeWordKey(e.word);
    const dict = map[key] || null;
    const en = stripVietnameseAccents(e.word);
    const vi = stripVietnameseAccents(e.meaning || dict?.meaning || '');

    let rank = 99;
    if (en === q || vi === q) rank = 0;
    else if (en.startsWith(q)) rank = 1;
    else if (vi.startsWith(q)) rank = 2;
    else if (en.split(/\s+/).some((tok) => tok.startsWith(q))) rank = 3;
    else if (vi.split(/\s+/).some((tok) => tok.startsWith(q))) rank = 4;
    else if (en.includes(q)) rank = 5;
    else if (vi.includes(q)) rank = 6;

    if (rank < 99) scored.push({ entry: e, rank, en });
  }

  scored.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.en.localeCompare(b.en)));
  return scored.map((s) => s.entry);
}

/**
 * §3.1: Chia nhóm lưới tranh 3 cột trên Bìa sổ.
 * Mỗi từ chỉ xuất hiện ở ĐÚNG MỘT nhóm (nhóm đầu tiên khớp):
 *   1. Có thể quên (chỉ hiện khi có)
 *   2. Mỗi trang sách đã quét (mới nhất trước)
 *   3. Các bậc trình độ Cơ bản → Nâng cao (TIERS 1..5)
 *   4. Chưa xếp trình độ
 */
export function groupNotebookEntriesV5(entriesList, { bookPages = [], wordTierFn = wordTier } = {}) {
  const normalized = (Array.isArray(entriesList) ? entriesList : Object.values(entriesList || {}))
    .map((r) => normalizeEntry(r))
    .filter(Boolean);

  const byKey = new Map();
  for (const e of normalized) {
    byKey.set(normalizeWordKey(e.word), e);
  }

  const placed = new Set();
  const groups = [];

  // 1. Có thể quên
  const forgetItems = normalized
    .filter((e) => isWordMayForget(e))
    .sort((a, b) => String(b.lastQuizAt || b.lastSeenDay || '').localeCompare(String(a.lastQuizAt || a.lastSeenDay || '')));
  if (forgetItems.length > 0) {
    for (const e of forgetItems) placed.add(normalizeWordKey(e.word));
    groups.push({
      id: 'may_forget',
      kind: 'may_forget',
      title: 'Có thể quên',
      meta: 'làm chưa đúng khi ôn',
      color: '#7a3d06',
      allRemembered: false,
      items: forgetItems,
    });
  }

  // 2. Các trang sách đã quét (mới nhất trước)
  const sortedPages = [...(Array.isArray(bookPages) ? bookPages : [])].sort((a, b) =>
    String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))
  );
  for (const page of sortedPages) {
    const pageItems = [];
    for (const rawW of page.words || []) {
      const k = normalizeWordKey(rawW);
      if (!k || placed.has(k) || !byKey.has(k)) continue;
      placed.add(k);
      pageItems.push(byKey.get(k));
    }
    if (pageItems.length > 0) {
      groups.push({
        id: `book:${page.id}`,
        kind: 'book',
        title: page.title || 'Trang sách',
        meta: `quét từ sách · ${pageItems.length} từ`,
        color: '#1f3319',
        allRemembered: pageItems.every((e) => isWordRemembered(e)),
        items: pageItems,
      });
    }
  }

  // 3. Các bậc trình độ 1..5
  const tierBuckets = new Map(TIERS.map((t) => [t.id, []]));
  const untiered = [];

  const remaining = normalized
    .filter((e) => !placed.has(normalizeWordKey(e.word)))
    .sort((a, b) => String(b.lastSeenDay || '').localeCompare(String(a.lastSeenDay || '')));

  for (const e of remaining) {
    const k = normalizeWordKey(e.word);
    placed.add(k);
    const t = wordTierFn(k)?.tier || null;
    if (t && tierBuckets.has(t)) tierBuckets.get(t).push(e);
    else untiered.push(e);
  }

  for (const tier of TIERS) {
    const items = tierBuckets.get(tier.id) || [];
    if (!items.length) continue;
    const allRem = items.every((e) => isWordRemembered(e));
    groups.push({
      id: `tier:${tier.id}`,
      kind: 'tier',
      title: tier.vi,
      meta: allRem ? `${items.length} từ · nhớ hết` : `${items.length} từ`,
      color: '#1f3319',
      allRemembered: allRem,
      items,
    });
  }

  // 4. Chưa xếp trình độ
  if (untiered.length > 0) {
    const allRem = untiered.every((e) => isWordRemembered(e));
    groups.push({
      id: 'untiered',
      kind: 'untiered',
      title: 'Chưa xếp trình độ',
      meta: allRem ? `${untiered.length} từ · nhớ hết` : `${untiered.length} từ`,
      color: '#1f3319',
      allRemembered: allRem,
      items: untiered,
    });
  }

  return groups;
}

/**
 * Danh mục màn thuần JS (không import React/JSX) — dùng chung cho mixer.js,
 * registry.js, unit test và script báo cáo phủ dữ liệu.
 * Chuẩn gốc: SDD-SCREEN-SYSTEM-v1.0.md §2.
 */

import { listenItems, speakItems, writeItems } from './items.js';
import { isSingleSpellableWord, isPictureSpellableWord } from './friendly/f02Logic.js';
import { canRunF05 } from './friendly/f05Logic.js';
import { canRunF07 } from './friendly/f07Logic.js';
import { canRunF10 } from './friendly/f10Logic.js';
import { canRunF11 } from './friendly/f11Logic.js';
import { isPictureLesson } from './pictureAdapter.js';
import { getScreenTitle } from '../../../../shared/screen-scenarios.js';

export const SLOTS = ['intro', 'listen', 'speak', 'read', 'write', 'boss'];

const ok = () => ({ ok: true, missing: [] });
const need = (cond, label) => (cond ? ok() : { ok: false, missing: [label] });
const notForPicture = () => ({ ok: false, missing: ['không áp dụng bài picture'] });

/**
 * Danh mục màn hoạt động (7 màn Tập trung + 11 màn Thân thiện; T-03 không chiếm vị trí).
 * Bài `picture` (Mới học): chỉ chạy 6 màn F-01, F-02, F-03, F-04, F-06, F-08 (D4, D5).
 */
export const SCREEN_CATALOG = [
  {
    code: 'T-01',
    name: 'Từ vựng',
    level: 'focus',
    slot: 'intro',
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : need((l?.vocabulary?.length || 0) >= 4, 'vocabulary ≥ 4')),
  },
  {
    code: 'T-02',
    name: 'Flashcard',
    level: 'focus',
    slot: 'intro',
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : need((l?.vocabulary?.length || 0) >= 4, 'vocabulary ≥ 4')),
  },
  {
    code: 'T-04',
    name: 'Đoạn văn',
    level: 'focus',
    slot: 'read',
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : need(Boolean(l?.reading?.passage), 'reading.passage')),
  },
  {
    code: 'T-05',
    name: 'Nghe câu',
    level: 'focus',
    slot: 'listen',
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : need(listenItems(l).length >= 3, 'câu nghe ≥ 3')),
  },
  {
    code: 'T-06',
    name: 'Nói theo',
    level: 'focus',
    slot: 'speak',
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : need(speakItems(l).length >= 3, 'câu nói ≥ 3')),
  },
  {
    code: 'T-07',
    name: 'Quiz',
    level: 'focus',
    slot: 'boss',
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : ok()),
  },
  {
    code: 'T-08',
    name: 'Viết câu',
    level: 'focus',
    slot: 'write',
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : need(writeItems(l, 0).length >= 3, 'câu 3–8 từ ≥ 3')),
  },
  // 11 màn Thân thiện (trạng thái mặc định trên server: 'test')
  {
    code: 'F-01',
    name: getScreenTitle('F-01'),
    level: 'friendly',
    slot: 'intro',
    phase: 3,
    canRun: (l) => need(((l?.vocabulary || l?.words)?.length || 0) >= 4, 'vocabulary ≥ 4'),
  },
  {
    code: 'F-02',
    name: getScreenTitle('F-02'),
    level: 'friendly',
    slot: 'write',
    phase: 4,
    canRun: (l) => {
      if (isPictureLesson(l)) {
        const list = l?.vocabulary || l?.words || [];
        return need(list.filter(isPictureSpellableWord).length >= 4, '≥ 4 từ đơn 3–6 chữ');
      }
      return need((l?.vocabulary || []).filter(isSingleSpellableWord).length >= 4, '≥ 4 từ đơn 3–10 chữ');
    },
  },
  {
    code: 'F-03',
    name: getScreenTitle('F-03'),
    level: 'friendly',
    slot: 'listen',
    phase: 3,
    canRun: (l) => {
      if (isPictureLesson(l)) {
        return need(((l?.vocabulary || l?.words)?.length || 0) >= 4, 'words ≥ 4');
      }
      return need((l?.vocabulary?.length || 0) >= 6, 'vocabulary ≥ 6');
    },
  },
  {
    code: 'F-04',
    name: getScreenTitle('F-04'),
    level: 'friendly',
    slot: 'speak',
    phase: 4,
    canRun: (l) => need(speakItems(l).length >= 3, 'câu nói ≥ 3'),
  },
  {
    code: 'F-05',
    name: getScreenTitle('F-05'),
    level: 'friendly',
    slot: 'read',
    phase: 4,
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : canRunF05(l)),
  },
  {
    code: 'F-06',
    name: getScreenTitle('F-06'),
    level: 'friendly',
    slot: 'boss',
    phase: 3,
    canRun: () => ok(),
  },
  {
    code: 'F-07',
    name: getScreenTitle('F-07'),
    level: 'friendly',
    slot: 'listen',
    phase: 4,
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : canRunF07(l)),
  },
  {
    code: 'F-08',
    name: getScreenTitle('F-08'),
    level: 'friendly',
    slot: 'read',
    phase: 3,
    canRun: (l) => {
      if (isPictureLesson(l)) {
        return need(((l?.vocabulary || l?.words)?.length || 0) >= 4, 'words ≥ 4');
      }
      return need((l?.vocabulary?.length || 0) >= 6, 'vocabulary ≥ 6');
    },
  },
  {
    code: 'F-09',
    name: getScreenTitle('F-09'),
    level: 'friendly',
    slot: 'write',
    phase: 3,
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : need(writeItems(l, 0).length >= 3, 'câu 3–8 từ ≥ 3')),
  },
  {
    code: 'F-10',
    name: getScreenTitle('F-10'),
    level: 'friendly',
    slot: 'speak',
    phase: 4,
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : canRunF10(l)),
  },
  {
    code: 'F-11',
    name: getScreenTitle('F-11'),
    level: 'friendly',
    slot: 'read',
    phase: 4,
    canRun: (l) => (isPictureLesson(l) ? notForPicture() : canRunF11(l)),
  },
];

export const getScreenMeta = (code) => SCREEN_CATALOG.find((s) => s.code === code) || null;

/**
 * Danh mục đầy đủ 19 mã màn (8 T + 11 F) dùng cho Admin `/admin/screens` (PHASE2 §3.1–3.2).
 */
export const FULL_SCREEN_DIRECTORY = [
  ...SCREEN_CATALOG.slice(0, 2),
  {
    code: 'T-03',
    name: 'Ngữ pháp',
    level: 'focus',
    slot: null,
    fixedNote: 'Không chiếm vị trí · dùng làm mẹo pet',
    locked: true,
    canRun: (l) => need((l?.grammar?.length || 0) > 0, 'grammar ≥ 1'),
  },
  ...SCREEN_CATALOG.slice(2, 7),
  getScreenMeta('F-01'),
  getScreenMeta('F-02'),
  getScreenMeta('F-03'),
  getScreenMeta('F-04'),
  getScreenMeta('F-05'),
  getScreenMeta('F-06'),
  getScreenMeta('F-07'),
  getScreenMeta('F-08'),
  getScreenMeta('F-09'),
  getScreenMeta('F-10'),
  getScreenMeta('F-11'),
];


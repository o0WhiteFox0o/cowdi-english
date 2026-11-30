import test from 'node:test';
import assert from 'node:assert/strict';
import { HUMAN_CAST, fillCast, fillCastDeep, mergeDynamicCast, resetCast, BASE_CAST_IDS } from './human-cast.js';
import { SEASON2_LESSONS, SEASON2_UNITS } from './story-season2.js';
import { UNIT_NARRATOR } from './story-defaults.js';

test('C1: token resolve đúng, tự viết hoa đầu câu', () => {
  resetCast();
  assert.equal(fillCast('Sáng nay {tom} tới. {tom.title} mới đến.'), 'Sáng nay thầy Sơn tới. Thầy mới đến.');
  assert.equal(fillCast('Good morning, {tom.en}!'), 'Good morning, Mr. Son!');
  assert.equal(fillCast('{ong_tu} hỏi: "{tom.name} đâu?"'), 'Ông Tư hỏi: "Sơn đâu?"');
  assert.equal(fillCast('Chào {pet} nhé'), 'Chào {pet} nhé'); // token không phải NPC giữ nguyên
});

test('C2: Admin đổi tên/xưng hô → mọi câu đổi theo, không sửa kịch bản', () => {
  resetCast();
  const changed = mergeDynamicCast({ cast: [{ id: 'tom', titleVi: 'cô', nameVi: 'Hà', titleEn: 'Ms.', nameEn: 'Ha', memberVi: 'Chị Hà (nhóm nội dung)' }] });
  assert.equal(changed, true);
  assert.equal(HUMAN_CAST.tom.nameVi, 'cô Hà');
  assert.equal(fillCast('{tom.title} mới đến, chào {tom.title} nhé. Hi {tom.en}!'), 'Cô mới đến, chào cô nhé. Hi Ms. Ha!');
  resetCast();
});

test('C3: Vai gốc không tắt được; vai tự thêm thêm/tắt được', () => {
  resetCast();
  mergeDynamicCast({ cast: [{ id: 'tom', isActive: false }, { id: 'co_hoa', titleVi: 'cô', nameVi: 'Hoa', nameEn: 'Hoa', titleEn: 'Ms.' }] });
  assert.ok(HUMAN_CAST.tom);
  assert.equal(HUMAN_CAST.co_hoa.nameVi, 'cô Hoa');
  mergeDynamicCast({ cast: [{ id: 'co_hoa', isActive: false }] });
  assert.equal(HUMAN_CAST.co_hoa, undefined);
  resetCast();
});

test('C4: Kịch bản không còn viết cứng tên nhân vật, mọi token đều resolve được', () => {
  resetCast();
  const all = JSON.stringify([SEASON2_LESSONS, SEASON2_UNITS, UNIT_NARRATOR]);
  assert.equal(/[Tt]hầy Tom|Mr\. Tom/.test(all), false, 'Còn tên cứng "Tom"');
  const filled = JSON.stringify(fillCastDeep([SEASON2_LESSONS, SEASON2_UNITS, UNIT_NARRATOR]));
  const left = filled.match(/\{[a-z_]+(\.[a-z_]+)?\}/g)?.filter((t) => t !== '{pet}') || [];
  assert.deepEqual(left, [], `Token không resolve: ${left.join(', ')}`);
  for (const id of BASE_CAST_IDS) assert.ok(HUMAN_CAST[id].nameVi && HUMAN_CAST[id].nameEn);
});

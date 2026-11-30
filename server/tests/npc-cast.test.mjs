import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCastInput, buildAdminList } from '../utils/npc-cast.js';

test('N1: validate chặn token, markup, tên trống, tắt vai gốc', () => {
  assert.equal(validateCastInput('tom', { nameVi: 'Sơn', titleVi: 'thầy' }).ok, true);
  assert.equal(validateCastInput('tom', { nameVi: '{minh}' }).ok, false);
  assert.equal(validateCastInput('tom', { nameVi: '<b>x</b>' }).ok, false);
  assert.equal(validateCastInput('tom', { nameVi: '' }).ok, false);
  assert.equal(validateCastInput('tom', { nameVi: 'Sơn', isActive: false }).ok, false);
  assert.equal(validateCastInput('Bad-Id', { nameVi: 'X' }).ok, false);
  assert.equal(validateCastInput('co_hoa', { nameVi: 'Hoa' }).value.nameEn, 'Hoa');
});

test('N2: danh sách admin gộp vai gốc + vai tự thêm', () => {
  const list = buildAdminList([
    { npc_id: 'tom', title_vi: 'thầy', name_vi: 'Sơn', title_en: 'Mr.', name_en: 'Son', role_vi: '', member_vi: 'Sonny', is_active: 1 },
    { npc_id: 'co_hoa', title_vi: 'cô', name_vi: 'Hoa', title_en: 'Ms.', name_en: 'Hoa', role_vi: '', member_vi: '', is_active: 1 },
  ]);
  assert.equal(list.find((c) => c.id === 'tom').overridden, true);
  assert.equal(list.find((c) => c.id === 'minh').overridden, false);
  assert.equal(list.find((c) => c.id === 'co_hoa').isBase, false);
});

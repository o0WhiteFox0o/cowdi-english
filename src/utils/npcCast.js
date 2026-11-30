// src/utils/npcCast.js — Nạp dàn nhân vật NPC động từ /api/npc-cast vào HUMAN_CAST.
// Áp bản lưu gần nhất ngay khi tải module (tránh chớp tên cũ), rồi làm mới từ server.
import { mergeDynamicCast } from '../../shared/human-cast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const CACHE_KEY = 'cowdi.npcCast.v1';

export function applyCachedCast() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return mergeDynamicCast(JSON.parse(raw));
  } catch { /* localStorage có thể bị chặn */ }
  return false;
}

/** @returns {Promise<boolean>} có thay đổi tên hiển thị hay không */
export async function refreshCast() {
  try {
    const r = await fetch(`${API_BASE}/api/npc-cast`);
    if (!r.ok) return false;
    const data = await r.json();
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* bỏ qua */ }
    return mergeDynamicCast(data);
  } catch {
    return false;
  }
}

applyCachedCast();

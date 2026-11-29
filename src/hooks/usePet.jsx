import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useUser } from './useUser';
import {
  PET_REGISTRY, checkUnlockCondition, mergeDynamicPetCatalog,
  QUIZ_TO_SKILL, DAILY_QUESTS, WEEKLY_QUESTS, PET_ACHIEVEMENTS,
} from '../data/pets';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const PET_STORAGE_PREFIX = 'cowdi_pet_data';

function getPetStorageKey(userId) {
  return userId ? `${PET_STORAGE_PREFIX}_${userId}` : PET_STORAGE_PREFIX;
}

// ── Migrate old skill names → new 4-language-skill names ───────────────────
function migrateSkills(skills) {
  if (!skills) return { listening: 0, speaking: 0, reading: 0, writing: 0 };
  // Already migrated?
  if ('listening' in skills || 'speaking' in skills || 'reading' in skills || 'writing' in skills) {
    return {
      listening: skills.listening || 0,
      speaking: skills.speaking || 0,
      reading: skills.reading || 0,
      writing: skills.writing || 0,
    };
  }
  // Old format: speech→speaking, intelligence→reading, perception→listening, creativity→writing
  return {
    listening: skills.perception || 0,
    speaking: skills.speech || 0,
    reading: skills.intelligence || 0,
    writing: skills.creativity || 0,
  };
}

function migratePetCollection(collection) {
  if (!collection) return {};
  const migrated = {};
  for (const [id, pet] of Object.entries(collection)) {
    migrated[id] = { instanceId: pet.instanceId || id, ...pet, skills: migrateSkills(pet.skills) };
  }
  return migrated;
}

const DEFAULT_PET_DATA = {
  activePetId: null,
  nickname: '',
  collection: {},
  ownedItems: [],
  dailyQuests: { date: null, completed: [] },
  weeklyQuests: { week: null, completed: [], lessonsThisWeek: 0, perfectThisWeek: 0 },
  petAchievements: [],
};

function loadPetData(userId) {
  try {
    const raw = localStorage.getItem(getPetStorageKey(userId));
    if (raw) {
      const parsed = { ...DEFAULT_PET_DATA, ...JSON.parse(raw) };
      parsed.collection = migratePetCollection(parsed.collection);
      return parsed;
    }
  } catch { /* ignore */ }
  return { ...DEFAULT_PET_DATA };
}

function savePetData(data, userId) {
  localStorage.setItem(getPetStorageKey(userId), JSON.stringify(data));
}

// Merge local vs remote: các giá trị chỉ tăng (XP pet, coins đã kiếm/đã tiêu, bộ sưu tập,
// item, thành tựu) lấy max/union → không thể "hồi" coin hay mất XP pet sau F5.
function mergePetData(local, remote) {
  const l = { ...DEFAULT_PET_DATA, ...(local || {}) };
  const r = { ...DEFAULT_PET_DATA, ...(remote || {}) };
  const collection = {};
  const ids = new Set([...Object.keys(l.collection || {}), ...Object.keys(r.collection || {})]);
  for (const id of ids) {
    const a = l.collection?.[id];
    const b = r.collection?.[id];
    if (!a || !b) { collection[id] = a || b; continue; }
    const newer = (a.needsUpdatedAt || '') >= (b.needsUpdatedAt || '') ? a : b;
    const skills = { listening: 0, speaking: 0, reading: 0, writing: 0 };
    for (const k of Object.keys(skills)) skills[k] = Math.max(a.skills?.[k] || 0, b.skills?.[k] || 0);
    collection[id] = {
      instanceId: id,
      ...newer,
      skills,
      totalXpEarned: Math.max(a.totalXpEarned || 0, b.totalXpEarned || 0),
      // Server là nguồn sự thật cho cấp tiến hoá
      evolution: (b.evolution !== undefined && b.evolution !== null) ? b.evolution : (a.evolution || 0),
    };
  }
  const latestTouch = (d) => Object.values(d.collection || {}).reduce((m, p) => (p.needsUpdatedAt || '') > m ? p.needsUpdatedAt : m, '');
  const newerRoot = latestTouch(l) >= latestTouch(r) ? l : r;
  return {
    ...newerRoot,
    collection,
    ownedItems: [...new Set([...(l.ownedItems || []), ...(r.ownedItems || [])])],
    petAchievements: [...new Set([...(l.petAchievements || []), ...(r.petAchievements || [])])],
    activePetId: collection[newerRoot.activePetId] ? newerRoot.activePetId : (Object.keys(collection)[0] || null),
  };
}

// Cowdi tự tạo, chưa được nuôi (0 XP, chưa tiến hoá) — khớp server/utils/invite-claims.js
function isUntouchedAutoCowdi(pet) {
  if (!pet || pet.speciesId !== 'cowdi') return false;
  if (pet.source && pet.source !== 'starter') return false;
  if (Number(pet.evolution || 0) > 0 || Number(pet.totalXpEarned || 0) > 0) return false;
  const s = pet.skills || {};
  return (Number(s.listening) || 0) + (Number(s.speaking) || 0) + (Number(s.reading) || 0) + (Number(s.writing) || 0) === 0;
}

function hasPets(data) {
  return Boolean(data?.collection && Object.keys(data.collection).length > 0);
}

// Các trang tự xử lý pet khởi đầu ⇒ không tự cấp Cowdi khi đang ở đây
function isStarterDeferredPath(location) {
  const path = location?.pathname || '';
  if (path.startsWith('/i/') || path.startsWith('/auth-callback')) return true;
  if (path.startsWith('/friends') && /[?&]add=/.test(location?.search || '')) return true;
  return false;
}

// ── Chuẩn hoá pet data. Chỉ tạo Cowdi tạm cho KHÁCH chưa đăng nhập (allowCreate).
// Người đã đăng nhập: pet khởi đầu do server quyết định (/api/starter/*).
function ensureInitialPet(data, { allowCreate = false } = {}) {
  if (hasPets(data)) {
    for (const [id, pet] of Object.entries(data.collection)) {
      if (pet && !pet.instanceId) pet.instanceId = id;
    }
    return data;
  }
  if (!allowCreate) {
    return { ...DEFAULT_PET_DATA, ...(data || {}), collection: {}, activePetId: null };
  }
  if (typeof window !== 'undefined' && localStorage.getItem('cowdi_pending_invite')) {
    return data || { ...DEFAULT_PET_DATA };
  }
  return {
    ...data,
    activePetId: 'cowdi_1',
    collection: {
      cowdi_1: {
        instanceId: 'cowdi_1',
        speciesId: 'cowdi',
        customName: 'Cowdi',
        evolution: 0,
        skills: { listening: 0, speaking: 0, reading: 0, writing: 0 },
        needs: { energy: 80, happiness: 80, health: 80, knowledge: 80 },
        cosmetics: { hat: null, outfit: null, room: null, effect: null },
        totalXpEarned: 0,
        source: 'starter',
        needsUpdatedAt: new Date().toISOString(),
        unlockedAt: new Date().toISOString(),
      },
    },
  };
}

const PetContext = createContext(null);

export function PetProvider({ children }) {
  const { user, authFetch } = useAuth();
  const { userData, addXP, claimServerReward } = useUser();
  const location = useLocation();
  const navigate = useNavigate();
  const [petData, setPetData] = useState(() => ensureInitialPet(loadPetData(user?.id || null), { allowCreate: !user }));
  // Trạng thái pet khởi đầu cho user đã đăng nhập mà bộ sưu tập rỗng
  // status: idle | checking | pending (có lời mời chờ chọn) | done | error
  const [starterState, setStarterState] = useState({ status: 'idle', pendingInvite: null, error: null });
  const [loadedUid, setLoadedUid] = useState(null);
  const redirectedPendingRef = useRef(false);
  const [, setCatalogVersion] = useState(0);

  // Đồng bộ danh mục pet mới & avatar bổ sung từ Admin (/api/pet-motion/catalog)
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/api/pet-motion/catalog`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data) return;
        if (mergeDynamicPetCatalog(data, API_BASE)) {
          setCatalogVersion((v) => v + 1);
        }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const syncTimerRef = useRef(null);
  const currentUserIdRef = useRef(null);
  // Guard: chỉ persist sau khi đã load đúng dữ liệu cho user hiện tại
  const readyRef = useRef(!user);
  const petDataRef = useRef(petData);
  petDataRef.current = petData;
  const pendingSyncRef = useRef(false);

  const pushPetData = useCallback((data, { keepalive = false } = {}) => {
    if (!user) return Promise.resolve();
    // Không bao giờ đẩy bộ sưu tập rỗng lên server (tránh xoá pet do server cấp)
    if (!hasPets(data)) return Promise.resolve();
    return authFetch('/api/pet-data', { method: 'PUT', body: JSON.stringify(data), keepalive })
      .then((r) => { if (r.ok) pendingSyncRef.current = false; })
      .catch(() => {});
  }, [user, authFetch]);

  // ── Load pet data on user change ─────────────────────────────────────────
  useEffect(() => {
    const uid = user?.id || null;
    if (uid === currentUserIdRef.current) return;
    currentUserIdRef.current = uid;
    readyRef.current = false; // Block persist cho đến khi load xong
    setLoadedUid(null);
    setStarterState({ status: 'idle', pendingInvite: null, error: null });
    redirectedPendingRef.current = false;

    if (!uid) {
      setPetData(ensureInitialPet(loadPetData(null), { allowCreate: true }));
      readyRef.current = true;
      return;
    }
    authFetch('/api/pet-data')
      .then((r) => r.ok ? r.json() : null)
      .then((remote) => {
        const local = loadPetData(uid);
        let merged;
        if (remote && typeof remote === 'object') {
          const remoteCol = migratePetCollection(remote.collection);
          // Cowdi tạm chỉ có ở máy này (chưa từng lên server) mà server đã có pet khác
          // ⇒ bỏ đi, tránh Cowdi "quay lại" sau khi đã chọn Quay pet khởi đầu.
          if (Object.keys(remoteCol).length > 0 && local.collection) {
            for (const [id, pet] of Object.entries(local.collection)) {
              if (!remoteCol[id] && isUntouchedAutoCowdi(pet)) delete local.collection[id];
            }
          }
          merged = mergePetData(local, { ...remote, collection: remoteCol });
        } else {
          merged = local;
        }
        setPetData(ensureInitialPet(merged));
        readyRef.current = true;
        setLoadedUid(uid);
      })
      .catch(() => {
        setPetData(ensureInitialPet(loadPetData(uid)));
        readyRef.current = true;
        setLoadedUid(uid);
      });
  }, [user?.id]);

  // Thay toàn bộ pet data bằng bản server trả về (không merge với local)
  const replacePetData = useCallback((serverData) => {
    if (!serverData || typeof serverData !== 'object') return;
    const next = ensureInitialPet({
      ...DEFAULT_PET_DATA,
      ...serverData,
      collection: migratePetCollection(serverData.collection),
    });
    savePetData(next, user?.id || null);
    setPetData(next);
  }, [user?.id]);

  // ── Pet khởi đầu do server quyết định (GEMINI-INVITE-STARTER-FIX §3.2) ──
  const resolveStarter = useCallback(async ({ allowDefault = true } = {}) => {
    if (!user) return null;
    setStarterState({ status: 'checking', pendingInvite: null, error: null });
    try {
      const res = await authFetch('/api/starter/status');
      if (!res.ok) throw new Error(`status ${res.status}`);
      const status = await res.json();
      if (status.hasPet) {
        const r = await authFetch('/api/pet-data');
        const remote = r.ok ? await r.json() : null;
        if (remote) replacePetData(remote);
        setStarterState({ status: 'done', pendingInvite: null, error: null });
        return status;
      }
      if (status.pendingInvite) {
        setStarterState({ status: 'pending', pendingInvite: status.pendingInvite, error: null });
        return status;
      }
      if (!allowDefault) {
        setStarterState({ status: 'idle', pendingInvite: null, error: null });
        return status;
      }
      const d = await authFetch('/api/starter/default', { method: 'POST', body: '{}' });
      const data = await d.json().catch(() => ({}));
      if (d.ok && data.petData) {
        replacePetData(data.petData);
        setStarterState({ status: 'done', pendingInvite: null, error: null });
      } else if (data.pendingInvite) {
        setStarterState({ status: 'pending', pendingInvite: data.pendingInvite, error: null });
      } else {
        setStarterState({ status: 'error', pendingInvite: null, error: data.error || 'Không nhận được pet khởi đầu.' });
      }
      return status;
    } catch {
      setStarterState({ status: 'error', pendingInvite: null, error: 'Không kết nối được máy chủ.' });
      return null;
    }
  }, [user, authFetch, replacePetData]);

  // Đăng nhập + bộ sưu tập rỗng ⇒ hỏi server (trừ khi đang ở trang mời / callback)
  useEffect(() => {
    if (!user || loadedUid !== user.id) return;
    if (hasPets(petData)) return;
    if (starterState.status !== 'idle') return;
    if (isStarterDeferredPath(location)) return;
    resolveStarter();
  }, [user, loadedUid, petData, starterState.status, location, resolveStarter]);

  // Có lời mời đang chờ chọn ⇒ đưa về màn chọn pet (1 lần / phiên)
  useEffect(() => {
    if (starterState.status !== 'pending' || !starterState.pendingInvite) return;
    if (redirectedPendingRef.current || isStarterDeferredPath(location)) return;
    redirectedPendingRef.current = true;
    navigate(`/i/${starterState.pendingInvite}`);
  }, [starterState, location, navigate]);

  // ── Auto-save + sync ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!readyRef.current) return; // Chưa load xong – không ghi đè
    savePetData(petData, user?.id || null);
    if (user) {
      pendingSyncRef.current = true;
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => pushPetData(petData), 3000);
    }
  }, [petData]);

  // Flush khi rời trang / ẩn tab để không mất thay đổi trong 3s debounce
  useEffect(() => {
    if (!user) return;
    const flush = () => {
      if (!pendingSyncRef.current || !readyRef.current) return;
      clearTimeout(syncTimerRef.current);
      pushPetData(petDataRef.current, { keepalive: true });
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user, pushPetData]);

  // ── Reset daily/weekly quests ────────────────────────────────────────────
  useEffect(() => {
    const today = new Date().toDateString();
    const weekNum = getWeekNumber();
    setPetData((prev) => {
      let next = prev;
      if (prev.dailyQuests.date !== today) {
        next = { ...next, dailyQuests: { date: today, completed: [] } };
      }
      if (prev.weeklyQuests.week !== weekNum) {
        next = { ...next, weeklyQuests: { week: weekNum, completed: [], lessonsThisWeek: 0, perfectThisWeek: 0 } };
      }
      return next === prev ? prev : next;
    });
  }, []);

  // ── Compute needs decay for active pet ───────────────────────────────────
  const getActivePetWithDecay = useCallback(() => {
    const pet = petData.collection[petData.activePetId];
    if (!pet) return null;
    const now = Date.now();
    const lastUpdate = new Date(pet.needsUpdatedAt || now).getTime();
    const hoursPassed = Math.max(0, (now - lastUpdate) / (1000 * 60 * 60));
    const decay = Math.floor(hoursPassed * 2);
    return {
      ...pet,
      needs: {
        energy: Math.max(0, (pet.needs?.energy ?? 80) - decay),
        happiness: Math.max(0, (pet.needs?.happiness ?? 80) - decay),
        health: Math.max(0, (pet.needs?.health ?? 80) - Math.floor(hoursPassed * 1)),
        knowledge: Math.max(0, (pet.needs?.knowledge ?? 80) - decay),
      },
    };
  }, [petData]);

  // ── Update active pet helper ─────────────────────────────────────────────
  const updateActivePet = useCallback((updater) => {
    setPetData((prev) => {
      const id = prev.activePetId;
      if (!id || !prev.collection[id]) return prev;
      const pet = prev.collection[id];
      const updated = typeof updater === 'function' ? updater(pet) : { ...pet, ...updater };
      // v2: KHÔNG tự tính lại `evolution` từ XP — cấp chỉ đổi qua API tiến hoá (Phase 4).
      return {
        ...prev,
        collection: { ...prev.collection, [id]: updated },
      };
    });
  }, []);

  // ── Add skill points to active pet ───────────────────────────────────────
  const addSkillPoints = useCallback((quizCategory, correct, total) => {
    if (correct <= 0) return;
    const skill = QUIZ_TO_SKILL[quizCategory];
    const isPerfect = total > 0 && correct === total;
    // v2: +1 điểm kỹ năng mỗi câu đúng; nếu trọn điểm (100%) thưởng thêm +5 điểm
    const points = isPerfect ? correct + 5 : correct;
    if (skill === null || skill === undefined) {
      // mixed → chia đều cho 4 kỹ năng
      const each = Math.max(1, Math.floor(points / 4));
      updateActivePet((pet) => ({
        ...pet,
        skills: {
          listening: (pet.skills.listening || 0) + each,
          speaking: (pet.skills.speaking || 0) + each,
          reading: (pet.skills.reading || 0) + each,
          writing: (pet.skills.writing || 0) + each,
        },
        needsUpdatedAt: new Date().toISOString(),
      }));
      return;
    }
    updateActivePet((pet) => ({
      ...pet,
      skills: { ...pet.skills, [skill]: (pet.skills[skill] || 0) + points },
      needsUpdatedAt: new Date().toISOString(),
    }));
  }, [updateActivePet]);

  // ── Add all skills (legacy / manual) ──────────────────────────────────────
  const addAllSkillPoints = useCallback((amount) => {
    updateActivePet((pet) => ({
      ...pet,
      skills: {
        listening: (pet.skills.listening || 0) + amount,
        speaking: (pet.skills.speaking || 0) + amount,
        reading: (pet.skills.reading || 0) + amount,
        writing: (pet.skills.writing || 0) + amount,
      },
      needs: {
        ...pet.needs,
        energy: Math.min(100, (pet.needs?.energy ?? 80) + 30),
      },
      needsUpdatedAt: new Date().toISOString(),
    }));
  }, [updateActivePet]);

  // ── Feed pet (increase need) ─────────────────────────────────────────────
  const feedPet = useCallback((needType, amount) => {
    updateActivePet((pet) => ({
      ...pet,
      needs: {
        ...pet.needs,
        [needType]: Math.min(100, (pet.needs?.[needType] ?? 50) + amount),
      },
      needsUpdatedAt: new Date().toISOString(),
    }));
  }, [updateActivePet]);

  // ── On quiz complete → feed happiness ────────────────────────────────────
  const onQuizComplete = useCallback((quizCategory, correct, total) => {
    addSkillPoints(quizCategory, correct, total);
    const isPerfect = total > 0 && correct === total;
    feedPet('happiness', isPerfect ? 40 : 20);
  }, [addSkillPoints, feedPet]);

  // ── On lesson complete → feed energy (bỏ tự cộng +5 cả 4 kỹ năng) ─────────
  const onLessonComplete = useCallback(() => {
    feedPet('energy', 30);
  }, [feedPet]);

  // ── Evolve pet via server API (transaction) ──────────────────────────────
  const evolvePet = useCallback(async (instanceId) => {
    if (!user) return { ok: false, error: 'Cần đăng nhập để tiến hoá pet.' };
    try {
      const res = await authFetch(`/api/pets/${instanceId}/evolve`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Tiến hoá thất bại.', checks: data.checks };
      }
      setPetData((prev) => {
        const currentPet = prev.collection?.[instanceId];
        if (!currentPet) return prev;
        return {
          ...prev,
          collection: {
            ...prev.collection,
            [instanceId]: {
              ...currentPet,
              evolution: data.evolution,
              needsUpdatedAt: new Date().toISOString(),
            },
          },
        };
      });
      return { ok: true, pet: data.pet, evolution: data.evolution, wallet: data.wallet };
    } catch (err) {
      return { ok: false, error: err.message || 'Lỗi mạng khi tiến hoá.' };
    }
  }, [user, authFetch]);

  // ── On vocab review → feed knowledge ─────────────────────────────────────
  const onVocabReview = useCallback(() => {
    feedPet('knowledge', 25);
  }, [feedPet]);

  // ── Sữa thay thế Coins (D12) ─────────────────────────────────────────────
  const addCoins = useCallback((amount) => {
    // Tự động quy đổi sang Sữa tỉ lệ ×3
    if (typeof addXP === 'function') addXP(amount * 3);
  }, [addXP]);

  const addMilk = useCallback((amount) => {
    if (typeof addXP === 'function') addXP(amount);
  }, [addXP]);

  const spendCoins = useCallback(() => false, []);

  // ── Switch active pet ────────────────────────────────────────────────────
  const switchActivePet = useCallback((instanceId) => {
    if (!petData.collection[instanceId]) return;
    // Save current pet's needs with timestamp
    setPetData((prev) => {
      const currentId = prev.activePetId;
      const updated = { ...prev.collection };
      if (currentId && updated[currentId]) {
        updated[currentId] = { ...updated[currentId], needsUpdatedAt: new Date().toISOString() };
      }
      return { ...prev, activePetId: instanceId, collection: updated };
    });
  }, [petData.collection]);

  // ── Unlock pet ───────────────────────────────────────────────────────────
  const unlockPet = useCallback((speciesId) => {
    const species = PET_REGISTRY[speciesId];
    if (!species) return false;
    if (species.comingSoon) return false; // chưa ra mắt
    // Check if already owned
    const alreadyOwned = Object.values(petData.collection).some((p) => p.speciesId === speciesId);
    if (alreadyOwned) return false;
    // Check unlock condition
    if (!checkUnlockCondition(species.unlockCondition, userData, petData)) return false;

    const instanceId = `${speciesId}_${Date.now()}`;
    setPetData((prev) => ({
      ...prev,
      collection: {
        ...prev.collection,
        [instanceId]: {
          speciesId,
          customName: species.name,
          evolution: 0,
          skills: { listening: 0, speaking: 0, reading: 0, writing: 0 },
          needs: { energy: 100, happiness: 100, health: 100, knowledge: 100 },
          cosmetics: { hat: null, outfit: null, room: null, effect: null },
          totalXpEarned: 0,
          needsUpdatedAt: new Date().toISOString(),
          unlockedAt: new Date().toISOString(),
        },
      },
    }));
    return true;
  }, [petData, userData]);

  // ── Rename pet ───────────────────────────────────────────────────────────
  const renamePet = useCallback((instanceId, newName) => {
    setPetData((prev) => {
      if (!prev.collection[instanceId]) return prev;
      return {
        ...prev,
        collection: {
          ...prev.collection,
          [instanceId]: { ...prev.collection[instanceId], customName: newName.slice(0, 20) },
        },
      };
    });
  }, []);

  // ── Set nickname (for leaderboard) ───────────────────────────────────────
  const setNickname = useCallback((name) => {
    setPetData((prev) => ({ ...prev, nickname: name.slice(0, 20) }));
  }, []);

  // ── Buy item (D12: tạm ngừng bán đồ cũ bằng coins) ───────────────────────
  const buyItem = useCallback(() => false, []);

  // ── Equip/unequip item ───────────────────────────────────────────────────
  const equipItem = useCallback((instanceId, slot, itemId) => {
    setPetData((prev) => {
      const targetId = instanceId || prev.activePetId || Object.keys(prev.collection || {})[0];
      const pet = prev.collection?.[targetId];
      if (!pet) return prev;
      const updatedPet = {
        ...pet,
        instanceId: targetId,
        cosmetics: { ...(pet.cosmetics || { hat: null, outfit: null, room: null, effect: null }), [slot]: itemId || null },
        needsUpdatedAt: new Date().toISOString(),
      };
      const updated = {
        ...prev,
        collection: {
          ...prev.collection,
          [targetId]: updatedPet,
        },
      };
      savePetData(updated, user?.id || null);
      return updated;
    });
  }, [user]);

  // ── Use food item ────────────────────────────────────────────────────────
  const useFood = useCallback((itemId) => {
    const foodEffects = {
      food_pizza: { energy: 30 },
      food_milk: { energy: 20, happiness: 20, health: 20, knowledge: 20 },
      food_cake: { happiness: 40 },
      food_apple: { health: 30 },
      food_book: { knowledge: 30 },
    };
    const effects = foodEffects[itemId];
    if (!effects) return false;
    updateActivePet((pet) => {
      const needs = { ...pet.needs };
      for (const [key, val] of Object.entries(effects)) {
        needs[key] = Math.min(100, (needs[key] ?? 50) + val);
      }
      return { ...pet, needs, needsUpdatedAt: new Date().toISOString() };
    });
    return true;
  }, [updateActivePet]);

  // ── Complete daily quest ─────────────────────────────────────────────────
  const completeDailyQuest = useCallback((questId) => {
    setPetData((prev) => {
      if (prev.dailyQuests.completed.includes(questId)) return prev;
      const quest = DAILY_QUESTS.find((q) => q.id === questId);
      if (!quest || !quest.check(userData)) return prev;
      const completed = [...prev.dailyQuests.completed, questId];
      const bonus = completed.length === DAILY_QUESTS.length ? 75 : 0; // hoàn thành cả 3 nhiệm vụ ngày = 75 Sữa (D12)
      const milkReward = (quest.reward || 30) + bonus;
      if (user && typeof claimServerReward === 'function') {
        claimServerReward('daily_quest', questId, { questId, reward: milkReward });
      } else if (typeof addXP === 'function') {
        addXP(milkReward);
      }
      return {
        ...prev,
        dailyQuests: { ...prev.dailyQuests, completed },
      };
    });
  }, [user, userData, addXP, claimServerReward]);

  // ── Check pet achievements ───────────────────────────────────────────────
  const checkPetAchievements = useCallback(() => {
    setPetData((prev) => {
      const newAch = [...prev.petAchievements];
      const newlyUnlocked = [];
      let changed = false;
      let milkToAdd = 0;
      for (const ach of PET_ACHIEVEMENTS) {
        if (!newAch.includes(ach.id) && ach.check(userData, prev)) {
          newAch.push(ach.id);
          newlyUnlocked.push(ach.id);
          milkToAdd += 90; // 90 Sữa per achievement (D12)
          changed = true;
        }
      }
      if (!changed) return prev;
      if (user && typeof claimServerReward === 'function') {
        for (const achId of newlyUnlocked) {
          claimServerReward('achievement', achId, { achId });
        }
      } else if (milkToAdd > 0 && typeof addXP === 'function') {
        addXP(milkToAdd);
      }
      return {
        ...prev,
        petAchievements: newAch,
      };
    });
  }, [user, userData, addXP, claimServerReward]);

  // Check achievements on data changes
  useEffect(() => {
    checkPetAchievements();
  }, [userData, petData.collection]);

  const value = {
    petData,
    getActivePetWithDecay,
    updateActivePet,
    addSkillPoints,
    addAllSkillPoints,
    feedPet,
    onQuizComplete,
    onLessonComplete,
    onVocabReview,
    addCoins,
    addMilk,
    spendCoins,
    switchActivePet,
    unlockPet,
    renamePet,
    setNickname,
    buyItem,
    equipItem,
    useFood,
    completeDailyQuest,
    evolvePet,
    setPetData,
    replacePetData,
    starterState,
    resolveStarter,
  };

  return <PetContext.Provider value={value}>{children}</PetContext.Provider>;
}

function getWeekNumber() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  return Math.ceil(((now - start) / 86400000 + start.getDay() + 1) / 7);
}

export function usePet() {
  const ctx = useContext(PetContext);
  if (!ctx) throw new Error('usePet must be used within PetProvider');
  return ctx;
}

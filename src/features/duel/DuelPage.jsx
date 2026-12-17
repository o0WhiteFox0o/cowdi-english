import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSEO } from '../../hooks/useSEO';
import { SEO_CONFIGS } from '../../data/seo-config';
import { useAuth } from '../../hooks/useAuth';
import { useFeature } from '../../hooks/useFeature';
import { usePet } from '../../hooks/usePet';
import { useUser } from '../../hooks/useUser';
import { generateDuelQuiz } from '../../data/quiz/duel-quiz-pool';
import { PET_REGISTRY, getEvolutionInfo, ELEMENT_COLORS } from '../../data/pets';
import { PetAvatar, bondOf, topSkillOf } from '../../pet-rig/PetAvatar';
import PetAura from '../../components/pet/PetAura';
import { usePetDirector } from '../../pet-director/DirectorContext';
import { useToast } from '../../components/layout/Toast';
import { useSound } from '../../hooks/useSound';
import { usePoll } from '../../hooks/usePoll';
import { useSocketStatus, useRealtime, useRealtimeDegraded, emitWithAck } from '../../lib/realtime';
import { safeJson, formatArenaError, fetchWithRetry, makeClientRequestId } from '../../utils/safeJson';
import { speakWord, stopSpeaking } from '../../utils/speech';
import Icon from '../../components/Icon';
import Emoji, { EmojiText } from '../../components/Emoji';
import { ARENA_CONFIG, BATTLE, PET_SKILLS, ticketsEnforced } from '../../../shared/game-config.js';
import { ARENA_SHOW_MATCHMAKING_UI } from '../../../shared/feature-flags.js';
import '../../styles/arena.css';

// Phòng đấu 2 người đang dở (để tải lại trang / quay lại /duel thì vào lại)
const ACTIVE_ROOM_KEY = 'cowdi_active_friend_room';

// ── League definitions (D15: 6 bậc LP) ──────────────────────────────────────
const LEAGUES = {
  bronze:   { name: 'Đồng',      icon: '🥉', color: '#CD7F32', bg: '#FFF3E0', min: 0 },
  silver:   { name: 'Bạc',       icon: '🥈', color: '#9E9E9E', bg: '#F5F5F5', min: 200 },
  gold:     { name: 'Vàng',      icon: '🥇', color: '#FFC107', bg: '#FFFDE7', min: 500 },
  platinum: { name: 'Bạch kim',  icon: '💠', color: '#26C6DA', bg: '#E0F7FA', min: 900 },
  diamond:  { name: 'Kim cương', icon: '💎', color: '#00ACC1', bg: '#E0F2FE', min: 1400 },
  master:   { name: 'Cao thủ',   icon: '👑', color: '#E91E63', bg: '#FCE4EC', min: 2000 },
};

// ── Element theming ──────────────────────────────────────────
// Tên hệ lấy từ shared/game-config.js (qua ELEMENT_COLORS); ở đây chỉ giữ màu/emoji/tên chiêu.
// Màu hệ đồng bộ 10 hệ nguyên tố chuẩn tại STD-ART-STYLE-v1.1 (art-spec.json / cowdi-tokens.css).
const ELEMENT_FX = {
  metal:   { color: '#E8C46A', emoji: '⚙️', skillName: 'Steel Strike' },
  wood:    { color: '#7FB05A', emoji: '🌿', skillName: 'Leaf Storm' },
  water:   { color: '#6FB3D9', emoji: '💧', skillName: 'Aqua Blast' },
  fire:    { color: '#F08A5D', emoji: '🔥', skillName: 'Fireball' },
  earth:   { color: '#B98D5E', emoji: '🪨', skillName: 'Rock Smash' },
  dark:    { color: '#6B6BAA', emoji: '🌑', skillName: 'Shadow Bite' },
  light:   { color: '#F5D97A', emoji: '✨', skillName: 'Holy Ray' },
  neutral: { color: '#D9CFC4', emoji: '⚪', skillName: 'Tackle' },
  wind:    { color: '#8FD1C4', emoji: '🌪️', skillName: 'Gale Slash' },
  thunder: { color: '#9B8CE0', emoji: '⚡', skillName: 'Thunder Bolt' },
};
const ELEMENT_THEME = Object.fromEntries(
  Object.entries(ELEMENT_FX).map(([k, fx]) => [k, { ...fx, label: `${fx.emoji} ${ELEMENT_COLORS[k]?.name || k}` }]),
);

function getLeague(points) {
  if (points >= 2000) return 'master';
  if (points >= 1400) return 'diamond';
  if (points >= 900) return 'platinum';
  if (points >= 500) return 'gold';
  if (points >= 200) return 'silver';
  return 'bronze';
}

function getNextLeague(current) {
  const order = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'master'];
  const idx = order.indexOf(current);
  return idx < order.length - 1 ? order[idx + 1] : null;
}

function petEmoji(petSummary) {
  if (!petSummary?.speciesId) return '🐾';
  const species = PET_REGISTRY[petSummary.speciesId];
  if (!species) return '🐾';
  const evo = getEvolutionInfo(petSummary.speciesId, petSummary.evolution);
  return evo?.emoji || species.emoji;
}

// ── Resolve pet image or emoji (theo cấp pet.evolution, không theo XP) ──
function resolvePetImage(speciesId, stage) {
  if (!speciesId) return null;
  const evo = getEvolutionInfo(speciesId, stage);
  return evo?.image || null;
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h trước`;
  return `${Math.floor(hrs / 24)} ngày trước`;
}

// ── Category info ────────────────────────────────────────────
const CATEGORY_INFO = {
  all:        { label: 'Hỗn hợp',    icon: '🎲' },
  vocabulary: { label: 'Từ vựng',    icon: '📚' },
  grammar:    { label: 'Ngữ pháp',   icon: '🔤' },
  sentences:  { label: 'Câu',        icon: '✍️' },
  listening:  { label: 'Nghe',       icon: '🎧' },
};
const CATEGORY_KEYS = ['all', 'vocabulary', 'grammar', 'sentences', 'listening'];
const QUESTION_COUNT_OPTIONS = [10, 20, 30];
const MESSAGE_MAX = 280;

// ── Web Speech TTS helper (dùng chuẩn utils/speech.js) ───────
function speakText(text, rate = 0.9, callbacks = {}) {
  if (!text) return Promise.resolve();
  return speakWord(text, { rate, ...callbacks });
}

// ── Generate duel quiz from quiz bank + lesson quizzes ──────
// generateDuelQuiz is now imported from ../data/duel-quiz-pool

export default function DuelPage() {
  useSEO(SEO_CONFIGS['/duel']);
  const { user, authFetch } = useAuth();
  const canUsePvp = useFeature('pvp');
  const socketStatus = useSocketStatus();
  const realtimeDegraded = useRealtimeDegraded(15000);
  const { petData } = usePet();
  const { addXP, syncWallet, refreshWallet } = useUser();
  const [searchParams, setSearchParams] = useSearchParams();

  // FR-VIS-02: Thách đấu trực tiếp một người bạn (qua /duel?opponentId=...)
  const [friendOpponent, setFriendOpponent] = useState(null); // { id, nickname }

  // Mode: lobby | setup | creating | playing | result
  const [mode, setMode] = useState('lobby');

  useEffect(() => {
    const oppId = Number(searchParams.get('opponentId'));
    const oppNick = searchParams.get('opponentNick') || 'Bạn bè';
    if (Number.isInteger(oppId) && oppId > 0) {
      // "Thách đấu giao hữu" từ trang pet của bạn → gửi lời mời phòng 2 người 0 vé (hệ realtime mới),
      // không dùng luồng /api/duel cũ (tự chơi một mình rồi chờ bạn vào sau).
      setPendingFriendlyInvite({ id: oppId, nickname: oppNick });
      searchParams.delete('opponentId');
      searchParams.delete('opponentNick');
      setSearchParams(searchParams, { replace: true });
      return;
    }

    const twinFriendId = Number(searchParams.get('friendTwin'));
    if (Number.isInteger(twinFriendId) && twinFriendId > 0) {
      setPendingTwinFriendId(twinFriendId);
      searchParams.delete('friendTwin');
      setSearchParams(searchParams, { replace: true });
      return;
    }

    const roomId = searchParams.get('roomId');
    if (roomId) {
      searchParams.delete('roomId');
      setSearchParams(searchParams, { replace: true });
      (async () => {
        try {
          const res = await authFetch(`/api/arena/friend-room/${encodeURIComponent(roomId)}`);
          const data = await res.json();
          if (res.ok && data?.room && data.room.status === 'accepted') {
            enterFriendRoomMatch(data.room);
          } else {
            showToast(data?.error || 'Phòng đấu bạn bè không còn khả dụng.', 'warning');
          }
        } catch {
          showToast('Không thể tham gia phòng đấu bạn bè.', 'danger');
        }
      })();
    }
  }, [searchParams, setSearchParams]);

  // Lời mời giao hữu đến từ /duel?opponentId=... (trang pet của bạn)
  const [pendingFriendlyInvite, setPendingFriendlyInvite] = useState(null);
  // Đấu Bản sao số đến từ /duel?friendTwin=... hoặc chọn trong danh sách bạn bè
  const [pendingTwinFriendId, setPendingTwinFriendId] = useState(null);
  const [friendTwinPreview, setFriendTwinPreview] = useState(null);
  const [friendTwinLoading, setFriendTwinLoading] = useState(false);

  // Setup state (pre-create)
  const [setupCount, setSetupCount] = useState(10);
  const [setupCategory, setSetupCategory] = useState('all');
  const [setupMessage, setSetupMessage] = useState('');

  // Lobby data
  const [openDuels, setOpenDuels] = useState([]);
  const [myDuels, setMyDuels] = useState([]);
  const [myStats, setMyStats] = useState({ leaguePoints: 0, duelWins: 0, duelLosses: 0, duelStreak: 0, league: 'bronze' });
  const [arenaProfile, setArenaProfile] = useState({ tickets: 3, lp: 0, tier: 'bronze', winsThisWeek: 0, claimedWeeklyChests: [] });
  const [loading, setLoading] = useState(true);
  const [matchmaking, setMatchmaking] = useState(false);
  const [matchWaitLeft, setMatchWaitLeft] = useState(0);
  const [waitingQueueCount, setWaitingQueueCount] = useState(0);
  const matchCancelRef = useRef(false);
  const rewardRuleNotifiedRef = useRef(new Set());
  const matchForceBotRef = useRef(false);
  const matchQueueResolveRef = useRef(null);
  const [showFriendPicker, setShowFriendPicker] = useState(false);
  const [friendsList, setFriendsList] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [pendingFriendRoom, setPendingFriendRoom] = useState(null); // { roomId, friendName }
  const [incomingFriendRooms, setIncomingFriendRooms] = useState([]);
  const [onlineFriendIds, setOnlineFriendIds] = useState(() => new Set());
  const friendRoomCancelRef = useRef(false);
  const friendInviteWaitResolveRef = useRef(null);

  // Arena v2 match state
  const [arenaMatch, setArenaMatch] = useState(null);
  const [serverMatchId, setServerMatchId] = useState(null);
  const [pvpCountdown, setPvpCountdown] = useState(null);
  const [friendRoundReady, setFriendRoundReady] = useState(true);
  const [activeFriendRoomId, setActiveFriendRoomId] = useState(null);
  // Đối thủ tạm vắng (mất mạng / rời trang): mốc hết giờ giữ chỗ (ms) để hiện đếm ngược
  const [oppAwayUntil, setOppAwayUntil] = useState(null);
  const [oppAwayLeft, setOppAwayLeft] = useState(0);
  const activeFriendRoomIdRef = useRef(null);
  const modeRef = useRef('lobby');
  const rejoinCheckedRef = useRef(false);
  const [oppAnsweredCount, setOppAnsweredCount] = useState(0);
  const [waitingFriendFinish, setWaitingFriendFinish] = useState(false);
  const [waitingStepSync, setWaitingStepSync] = useState(false);
  const settledHandledRef = useRef(0);
  const roomVersionRef = useRef(0);
  const waitingStepSyncRef = useRef(false);
  const currentQRef = useRef(0);
  const questionsLenRef = useRef(0);
  const mySideRef = useRef('challenger');
  const quizStartTimeRef = useRef(null);
  const answersRef = useRef([]);
  const timesRef = useRef([]);
  const [arenaHasTicket, setArenaHasTicket] = useState(true);
  const [energy, setEnergy] = useState(0); // 0..5
  const [skillBubble, setSkillBubble] = useState(null); // { side: 'mine' | 'opponent', text: string, effectType?: string }
  const [mySkillCooldown, setMySkillCooldown] = useState(0);
  const [myLowHpUsed, setMyLowHpUsed] = useState(false);
  const [oppEnergy, setOppEnergy] = useState(0);
  const [oppCombo, setOppCombo] = useState(0);
  const [oppSkillCooldown, setOppSkillCooldown] = useState(0);
  const [oppLowHpUsed, setOppLowHpUsed] = useState(false);
  const [cloverSent, setCloverSent] = useState(false);

  // Quiz state
  const [questions, setQuestions] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quizStartTime, setQuizStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [activeDuelId, setActiveDuelId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [audioSpeaking, setAudioSpeaking] = useState(false);
  const [audioBlockedHint, setAudioBlockedHint] = useState(false);
  const timerRef = useRef(null);

  // Battle state
  const [myHp, setMyHp] = useState(100);
  const [opponentHp, setOpponentHp] = useState(100);
  const [battleAnim, setBattleAnim] = useState(null); // 'attack-mine', 'damage-opponent', etc.
  const [effectClass, setEffectClass] = useState(null); // element effect CSS class
  const [damagePopup, setDamagePopup] = useState(null); // { target, amount, isCritical }
  const [comboCount, setComboCount] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(null);
  const [opponentPet, setOpponentPet] = useState(null); // { speciesId, xp, name, emoji, image, element }
  const [challengerResults, setChallengerResults] = useState([]); // [{correct: bool, time}] per question
  const [questionTimes, setQuestionTimes] = useState([]); // seconds per question (my side)
  const [duelCategory, setDuelCategory] = useState('all'); // category of current active duel
  const [duelMessage, setDuelMessage] = useState(null); // challenger's message
  const [challengerNick, setChallengerNick] = useState(null); // challenger's nickname (when accepting)
  const [challengerTotalTime, setChallengerTotalTime] = useState(null); // challenger's total time (seconds)
  const battleAnimTimeoutRef = useRef(null);
  const myPetRef = useRef(null);
  const oppPetRef = useRef(null);
  const resultMyPetRef = useRef(null);
  const resultOppPetRef = useRef(null);

  // Result state
  const [result, setResult] = useState(null);
  // Bảng 3 Đối thủ (OMG3Q) & Đánh Boss Nguyên tố (Cách B)
  const [challengeBoard, setChallengeBoard] = useState(null);
  const [boardLoading, setBoardLoading] = useState(false);
  const [boardRefreshing, setBoardRefreshing] = useState(false);
  const [boardRefillSec, setBoardRefillSec] = useState(0);
  const [bossStatus, setBossStatus] = useState(null);
  const [bossBattleState, setBossBattleState] = useState(null);
  const showToast = useToast();
  const { play } = useSound();

  // Đếm ngược hồi lượt Làm mới (tự hồi +1 lượt mỗi 30 phút, tối đa 5 lượt)
  useEffect(() => {
    const nextAt = Number(challengeBoard?.nextRefillAt || 0);
    if (!nextAt || (challengeBoard?.refreshesRemaining ?? 5) >= (challengeBoard?.dailyRefreshLimit ?? 5)) {
      setBoardRefillSec(0);
      return;
    }
    const updateTick = () => {
      const left = Math.max(0, Math.ceil((nextAt - Date.now()) / 1000));
      setBoardRefillSec(left);
      return left;
    };
    if (updateTick() <= 0) return;
    const id = setInterval(() => {
      if (updateTick() <= 0) {
        clearInterval(id);
        authFetch('/api/arena/challenge-board')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => { if (d && Array.isArray(d.slots)) setChallengeBoard(d); })
          .catch(() => {});
      }
    }, 1000);
    return () => clearInterval(id);
  }, [challengeBoard?.nextRefillAt, challengeBoard?.refreshesRemaining, challengeBoard?.dailyRefreshLimit, authFetch]);

  const formatMmSs = (sec) => {
    const s = Math.max(0, Math.ceil(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  // ── Load lobby data ─────────────────────────────────────────
  const loadLobby = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    setBoardLoading(true);
    try {
      const [openRes, myRes, statsRes, arenaRes, boardRes, bossRes] = await Promise.all([
        canUsePvp ? authFetch('/api/duel/open').then(r => r.ok ? r.json() : []) : Promise.resolve([]),
        canUsePvp ? authFetch('/api/duel').then(r => r.ok ? r.json() : []) : Promise.resolve([]),
        authFetch('/api/my-stats').then(r => r.ok ? r.json() : {}),
        authFetch('/api/arena/profile').then(r => r.ok ? r.json() : null),
        authFetch('/api/arena/challenge-board').then(r => r.ok ? r.json() : null),
        authFetch('/api/arena/boss/status').then(r => r.ok ? r.json() : null),
      ]);
      setOpenDuels(Array.isArray(openRes) ? openRes : []);
      setMyDuels(Array.isArray(myRes) ? myRes : []);
      setMyStats(statsRes);
      if (arenaRes?.profile) {
        setArenaProfile(arenaRes.profile);
      }
      if (arenaRes?.wallet && typeof syncWallet === 'function') {
        syncWallet(arenaRes.wallet);
      }
      if (boardRes && Array.isArray(boardRes.slots)) {
        setChallengeBoard(boardRes);
      }
      if (bossRes?.boss) {
        setBossStatus(bossRes);
      }
    } catch {
      // silent
    }
    setBoardLoading(false);
    setLoading(false);
  }, [user, authFetch, syncWallet, canUsePvp]);

  useEffect(() => { loadLobby(); }, [loadLobby]);

  // Đếm ngược 3-2-1 đồng bộ khi 2 người chơi thật ghép phòng thành công (bot/boss vào thẳng)
  useEffect(() => {
    if (pvpCountdown === null) return;
    if (pvpCountdown <= 0) {
      setPvpCountdown(null);
      setQuizStartTime(Date.now());
      setQuestionStartTime(Date.now());
      return;
    }
    play('click');
    const t = setTimeout(() => setPvpCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [pvpCountdown, play]);

  // Timer for quiz
  useEffect(() => {
    if (mode === 'creating' || mode === 'playing' || mode === 'arena') {
      timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - quizStartTime) / 1000)), 200);
      return () => clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [mode, quizStartTime]);

  const playQuestionAudio = useCallback((text, rate = 0.9, isAuto = false) => {
    if (!text) return;
    setAudioBlockedHint(false);
    speakText(text, rate, {
      onStart: () => setAudioSpeaking(true),
      onEnd: () => setAudioSpeaking(false),
    }).catch(() => {
      setAudioSpeaking(false);
      if (isAuto) setAudioBlockedHint(true);
    });
  }, []);

  // Auto-play TTS for listening questions khi sang câu mới
  useEffect(() => {
    if (mode !== 'creating' && mode !== 'playing' && mode !== 'arena') return;
    setAudioBlockedHint(false);
    setAudioSpeaking(false);
    const q = questions[currentQ];
    const qAudio = q?.speak || q?.audioText || '';
    if (q && q.category === 'listening' && qAudio) {
      // Delay nhẹ cho UI mount xong
      const t = setTimeout(() => playQuestionAudio(qAudio, 0.9, true), 220);
      return () => {
        clearTimeout(t);
        stopSpeaking();
      };
    }
    return () => stopSpeaking();
  }, [mode, currentQ, questions, playQuestionAudio]);

  // Dừng TTS khi rời battle mode
  useEffect(() => {
    if (mode !== 'creating' && mode !== 'playing' && mode !== 'arena') {
      stopSpeaking();
      setAudioSpeaking(false);
      setAudioBlockedHint(false);
    }
  }, [mode]);

  const { register, dispatch } = usePetDirector();

  // Đăng ký slot 'battle' (luôn Tầng 1 — chỉ động tác, không chữ) theo pha trận / kết quả
  useEffect(() => {
    if (mode === 'result') {
      return register('battle', resultMyPetRef, { opp: resultOppPetRef });
    }
    if (mode === 'creating' || mode === 'playing' || mode === 'arena') {
      return register('battle', myPetRef, { opp: oppPetRef });
    }
    return undefined;
  }, [mode, register]);

  // Phát sự kiện battle_start khi vào đấu và battle_win / battle_lose khi có kết quả
  useEffect(() => {
    if (mode === 'creating' || mode === 'playing' || mode === 'arena') {
      dispatch('battle_start', { target: 'both' });
    } else if (mode === 'result' && result) {
      if (result.mode === 'created') {
        dispatch(result.score >= result.total / 2 ? 'battle_win' : 'battle_start', { target: 'mine' });
      } else if (!result.isDraw) {
        // Khi Hoà thì để cả 2 pet đứng im (idle), chỉ phát thắng/thua khi có phân định
        dispatch(result.isWin ? 'battle_win' : 'battle_lose', { target: 'mine' });
        dispatch(!result.isWin ? 'battle_win' : 'battle_lose', { target: 'opp' });
      }
    }
  }, [mode, result, dispatch]);

  // ── Open setup screen to configure a new duel ──────────────
  function openSetup() {
    play('click');
    setSetupCount(10);
    setSetupCategory('all');
    setSetupMessage('');
    setMode('setup');
  }

  // ── Start creating a new duel (after setup) ────────────────
  function startCreate() {
    const quiz = generateDuelQuiz(setupCount, setupCategory);
    if (!quiz || quiz.length < Math.min(5, setupCount)) {
      showToast('Không đủ câu hỏi cho chủ đề này!', 'danger');
      return;
    }
    if (quiz._fallbackUsed) {
      showToast('Chủ đề này không đủ câu, đã dùng pool tổng hợp.', 'info');
    }
    play('click');
    setQuestions(quiz);
    setAnswers(new Array(quiz.length).fill(-1));
    setQuestionTimes(new Array(quiz.length).fill(0));
    setCurrentQ(0);
    setSelectedOption(null);
    setQuizStartTime(Date.now());
    setQuestionStartTime(Date.now());
    setElapsed(0);
    setMyHp(100);
    setOpponentHp(100);
    setBattleAnim(null);
    setEffectClass(null);
    setDamagePopup(null);
    setComboCount(0);
    setChallengerResults([]); // no challenger results in creating mode
    setDuelCategory(setupCategory);
    setDuelMessage(null);
    setChallengerNick(null);
    setChallengerTotalTime(null);
    // Pick a random opponent pet for the entire match
    const petKeys = Object.keys(PET_REGISTRY).filter(k => k !== myPetInfo.speciesId);
    const randKey = petKeys[Math.floor(Math.random() * petKeys.length)] || Object.keys(PET_REGISTRY)[0];
    const randSpecies = PET_REGISTRY[randKey];
    const randImg = resolvePetImage(randKey, 2);
    setOpponentPet({
      speciesId: randKey,
      evolution: 2,
      group: randSpecies?.group || 'farm',
      name: randSpecies?.name || 'Đối thủ',
      emoji: randSpecies?.emoji || '🐾',
      image: randImg,
      element: randSpecies?.element || 'neutral',
    });
    setMode('creating');
  }

  // ── Get my pet element ────────────────────────────────────
  const myPetInfo = useMemo(() => {
    const pet = petData.collection[petData.activePetId];
    if (!pet) return { emoji: '🐮', element: 'neutral', group: 'farm', skills: {}, speciesId: null, evolution: 0 };
    const species = PET_REGISTRY[pet.speciesId];
    const evo = getEvolutionInfo(pet.speciesId, pet.evolution);
    return {
      emoji: evo?.emoji || species?.emoji || '🐮',
      element: species?.element || 'neutral',
      group: species?.group || 'farm',
      skills: pet.skills || {},
      speciesId: pet.speciesId,
      evolution: pet.evolution || 0,
      name: pet.customName || species?.name || 'Pet',
    };
  }, [petData]);

  const myPetImage = useMemo(() => resolvePetImage(myPetInfo.speciesId, myPetInfo.evolution), [myPetInfo]);
  // Pet đang dùng (để vẽ hào quang/đồ trang trí trên sân đấu)
  const activePet = petData?.collection?.[petData?.activePetId] || null;

  // ── Cancel Matchmaking ─────────────────────────────────────
  async function cancelMatchmaking() {
    matchCancelRef.current = true;
    setMatchmaking(false);
    setMatchWaitLeft(0);
    if (matchQueueResolveRef.current) {
      const resolve = matchQueueResolveRef.current;
      matchQueueResolveRef.current = null;
      resolve({ type: 'cancelled' });
    }
    if (socketStatus === 'connected') {
      emitWithAck('matchmaking:leave').catch(() => {});
    }
    try {
      await authFetch('/api/arena/matchmake/cancel', { method: 'POST' });
    } catch { /* ignore */ }
  }

  // ── Open Friend Picker for Arena PvP ───────────────────────
  async function openFriendPicker() {
    play('click');
    setShowFriendPicker(true);
    setFriendsLoading(true);
    try {
      const [res, presAck] = await Promise.all([
        authFetch('/api/friends'),
        socketStatus === 'connected' ? emitWithAck('presence:list') : Promise.resolve(null),
      ]);
      const data = await res.json();
      setFriendsList(Array.isArray(data?.friends) ? data.friends : []);
      if (presAck?.ok && Array.isArray(presAck.data?.onlineUserIds)) {
        setOnlineFriendIds(new Set(presAck.data.onlineUserIds.map(Number)));
      }
    } catch {
      setFriendsList([]);
    }
    setFriendsLoading(false);
  }

  // Đồng bộ refs cho usePoll (tránh tạo lại vòng poll mỗi lần đổi câu)
  waitingStepSyncRef.current = waitingStepSync;
  currentQRef.current = currentQ;
  questionsLenRef.current = questions.length;
  mySideRef.current = arenaMatch?.mySide || 'challenger';
  quizStartTimeRef.current = quizStartTime;
  activeFriendRoomIdRef.current = activeFriendRoomId;
  modeRef.current = mode;

  // Ghi nhớ phòng đang đấu (sessionStorage) để tải lại trang / quay lại /duel thì vào lại được
  useEffect(() => {
    try {
      if (activeFriendRoomId) sessionStorage.setItem(ACTIVE_ROOM_KEY, activeFriendRoomId);
      else sessionStorage.removeItem(ACTIVE_ROOM_KEY);
    } catch { /* ignore */ }
    if (!activeFriendRoomId) setOppAwayUntil(null);
  }, [activeFriendRoomId]);

  // Vào lại trận đang dở (sau khi tải lại trang, rớt mạng, hoặc quay lại từ trang khác)
  useEffect(() => {
    if (!user || loading || rejoinCheckedRef.current) return;
    rejoinCheckedRef.current = true;
    let savedId = null;
    try { savedId = sessionStorage.getItem(ACTIVE_ROOM_KEY); } catch { /* ignore */ }
    if (!savedId) return;
    (async () => {
      try {
        const res = await authFetch(`/api/arena/friend-room/${encodeURIComponent(savedId)}`);
        if (!res.ok) throw new Error('gone');
        const data = await res.json();
        const room = data?.room;
        if (room?.status === 'accepted') {
          enterFriendRoomMatch(room);
          showToast('Đã vào lại trận đấu đang dở.', 'info');
        } else {
          sessionStorage.removeItem(ACTIVE_ROOM_KEY);
        }
      } catch {
        try { sessionStorage.removeItem(ACTIVE_ROOM_KEY); } catch { /* ignore */ }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  // Rời màn Đấu trường giữa trận (chuyển trang trong app) → báo server "tạm vắng", giữ chỗ 20 giây
  useEffect(() => () => {
    const rId = activeFriendRoomIdRef.current;
    if (rId && modeRef.current === 'arena') {
      emitWithAck('room:away', { roomId: rId }, 1000).catch(() => {});
    }
  }, []);

  // Đếm ngược thời gian giữ chỗ của đối thủ
  useEffect(() => {
    if (!oppAwayUntil) return undefined;
    const tick = () => setOppAwayLeft(Math.max(0, Math.ceil((oppAwayUntil - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [oppAwayUntil]);

  // Join room 'lobby:arena' khi ở /duel để nhận matchmaking:stats; rời khi unmount
  // Khi socket kết nối lại trong lúc đang đấu phòng 2 người -> tự join lại để đồng bộ state
  useEffect(() => {
    if (socketStatus === 'connected' && mode === 'arena' && activeFriendRoomId) {
      emitWithAck('room:join', { roomId: activeFriendRoomId }).catch(() => {});
    }
  }, [socketStatus, mode, activeFriendRoomId]);

  useEffect(() => {
    if (realtimeDegraded) {
      showToast('Mất kết nối thời gian thực, đang thử lại…', 'warning');
    }
  }, [realtimeDegraded, showToast]);

  useRealtime('invite:status', (payload) => {
    if (friendInviteWaitResolveRef.current && payload?.roomId) {
      friendInviteWaitResolveRef.current(payload);
    }
  });

  // Join room 'lobby:arena' khi ở /duel để nhận matchmaking:stats; rời khi unmount
  useEffect(() => {
    if (socketStatus !== 'connected') return undefined;
    emitWithAck('lobby:join').catch(() => {});
    return () => {
      emitWithAck('lobby:leave').catch(() => {});
    };
  }, [socketStatus]);

  // Đồng bộ lời mời thách đấu bạn bè qua Socket.IO (chỉ chạy khi PvP mở cho staff)
  const fetchIncomingLobby = useCallback(async () => {
    if (!canUsePvp) {
      setIncomingFriendRooms([]);
      return;
    }
    try {
      const res = await authFetch('/api/arena/friend-room/incoming');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.rooms)) {
        setIncomingFriendRooms(data.rooms);
      }
    } catch { /* ignore */ }
  }, [authFetch, canUsePvp]);

  useEffect(() => {
    if (mode !== 'lobby' || pendingFriendRoom || activeFriendRoomId || matchmaking) return undefined;
    fetchIncomingLobby();
    const onResync = () => fetchIncomingLobby();
    window.addEventListener('cowdi:realtime-resync', onResync);
    return () => window.removeEventListener('cowdi:realtime-resync', onResync);
  }, [mode, pendingFriendRoom, activeFriendRoomId, matchmaking, fetchIncomingLobby]);

  useRealtime('invite:list', (payload) => {
    if (Array.isArray(payload?.rooms)) {
      setIncomingFriendRooms(payload.rooms);
    }
  });

  useRealtime('invite:new', (inv) => {
    if (!inv?.roomId) return;
    setIncomingFriendRooms((prev) => (prev.some((r) => r.roomId === inv.roomId) ? prev : [inv, ...prev]));
  });

  useRealtime('invite:closed', (payload) => {
    const rid = payload?.roomId;
    if (!rid) return;
    setIncomingFriendRooms((prev) => prev.filter((r) => r.roomId !== rid));
  });

  useRealtime('presence:snapshot', (payload) => {
    if (Array.isArray(payload?.onlineUserIds)) {
      setOnlineFriendIds(new Set(payload.onlineUserIds.map(Number)));
    }
  });

  useRealtime('presence:online', (payload) => {
    const uid = Number(payload?.userId);
    if (!uid) return;
    setOnlineFriendIds((prev) => {
      if (prev.has(uid)) return prev;
      const next = new Set(prev);
      next.add(uid);
      return next;
    });
  });

  useRealtime('presence:offline', (payload) => {
    const uid = Number(payload?.userId);
    if (!uid) return;
    setOnlineFriendIds((prev) => {
      if (!prev.has(uid)) return prev;
      const next = new Set(prev);
      next.delete(uid);
      return next;
    });
  });

  useRealtime('matchmaking:stats', (payload) => {
    const n = Number(payload?.waitingCount);
    if (Number.isFinite(n) && n >= 0) {
      setWaitingQueueCount(n);
    }
  });

  useRealtime('matchmaking:matched', (payload) => {
    if (matchQueueResolveRef.current && payload?.room) {
      const resolve = matchQueueResolveRef.current;
      matchQueueResolveRef.current = null;
      resolve({ type: 'matched', room: payload.room });
    }
  });

  useRealtime('matchmaking:timeout', () => {
    if (matchQueueResolveRef.current) {
      const resolve = matchQueueResolveRef.current;
      matchQueueResolveRef.current = null;
      resolve({ type: 'timeout' });
    }
  });

  async function respondIncomingFriendRoom(roomId, accept) {
    try {
      const petSnap = {
        speciesId: myPetInfo.speciesId || 'cowdi',
        evolution: myPetInfo.evolution ?? 0,
        skills: myPetInfo.skills || {},
        element: myPetInfo.element,
        group: myPetInfo.group,
      };
      const res = await authFetch(`/api/arena/friend-room/${encodeURIComponent(roomId)}/respond`, {
        method: 'POST',
        body: JSON.stringify({ accept, petSnapshot: petSnap }),
      });
      const data = await res.json();
      setIncomingFriendRooms((prev) => prev.filter((r) => r.roomId !== roomId));
      if (res.ok && accept && data?.room) {
        enterFriendRoomMatch(data.room);
      } else if (!res.ok) {
        showToast(data?.error || 'Không thể tham gia phòng.', 'danger');
      }
    } catch {
      showToast('Lỗi kết nối phòng đấu.', 'danger');
    }
  }

  // Helper áp dụng kết quả phòng 2 người (dùng chung cho socket room:result & REST fallback)
  const applyFriendRoomResult = useCallback((finalResult) => {
    if (!finalResult) return;
    const isCh = (mySideRef.current || 'challenger') === 'challenger';
    const isWin = finalResult.winner === (mySideRef.current || 'challenger');
    const isDraw = finalResult.winner === 'draw';
    const br = finalResult.battleResult || {};
    const myBr = isCh ? br.challenger : br.opponent;
    const oppBr = isCh ? br.opponent : br.challenger;
    const myHpPct = Math.round((myBr?.hpPct ?? 1) * 100);
    const theirHpPct = Math.round((oppBr?.hpPct ?? 1) * 100);
    const myProfile = isCh ? finalResult.challengerProfile : finalResult.opponentProfile;
    const rewardMilk = isCh ? (finalResult.challengerRewardMilk || 0) : (finalResult.opponentRewardMilk || 0);
    const lpDelta = isCh ? (finalResult.challengerLpDelta || 0) : (finalResult.opponentLpDelta || 0);

    setMyHp(myHpPct);
    setOpponentHp(theirHpPct);
    if (myProfile) setArenaProfile(myProfile);
    setActiveFriendRoomId(null);
    setOppAwayUntil(null);
    setWaitingStepSync(false);
    setWaitingFriendFinish(false);
    if (finalResult.forfeitedBy) {
      const iForfeited = Number(finalResult.forfeitedBy) === Number(user?.id);
      if (!iForfeited) {
        showToast(
          finalResult.forfeitReason === 'disconnect_timeout'
            ? 'Đối thủ mất kết nối quá lâu — Bạn chiến thắng!'
            : 'Đối thủ đã rời trận — Bạn chiến thắng!',
          'success'
        );
      } else if (finalResult.forfeitReason === 'disconnect_timeout') {
        showToast('Bạn mất kết nối quá 20 giây nên bị xử thua.', 'warning');
      }
    }
    setResult({
      mode: 'arena',
      matchId: finalResult.matchId,
      myScore: isCh ? finalResult.challengerScore : finalResult.opponentScore,
      theirScore: isCh ? finalResult.opponentScore : finalResult.challengerScore,
      myTime: Math.floor((Date.now() - (quizStartTimeRef.current || Date.now())) / 1000),
      theirTime: Math.round((oppBr?.totalTimeMs || 0) / 1000),
      myHpPct,
      theirHpPct,
      rewardMilk,
      lpDelta,
      hasTicket: finalResult.hasTicket,
      isBot: false,
      isWin,
      isDraw,
      battleLog: br.log || [],
      total: questionsLenRef.current,
    });
    setMode('result');
    // Sữa đấu trường do server ghi ledger → chỉ đọc lại ví, KHÔNG addXP (tránh cộng đôi)
    if (rewardMilk > 0) refreshWallet();
    play(isWin ? 'duelWin' : isDraw ? 'celebration' : 'duelLose');
  }, [user?.id, showToast, refreshWallet, play]);

  useRealtime('room:state', (room) => {
    if (!room || !activeFriendRoomId || room.roomId !== activeFriendRoomId) return;
    if (room.version != null) roomVersionRef.current = Number(room.version) || 0;
    const isCh = (room.mySide || mySideRef.current || 'challenger') === 'challenger';
    const oppObj = isCh ? room.opponent : room.challenger;
    setOppAnsweredCount(oppObj?.answeredCount || 0);
    if ((room.liveBattle?.settledCount || 0) > 0) {
      setMyHp(isCh ? room.liveBattle.challengerHpPct : room.liveBattle.opponentHpPct);
      setOpponentHp(isCh ? room.liveBattle.opponentHpPct : room.liveBattle.challengerHpPct);
    }
    if (room.question) {
      setPvpCountdown(null); // vào lại giữa trận: bỏ màn đếm ngược
      setFriendRoundReady(true);
    }
    if (room.question && Number.isInteger(room.currentIndex)) {
      setQuestions((prev) => {
        const next = Array.isArray(prev) ? [...prev] : [];
        next[room.currentIndex] = room.question;
        return next;
      });
    }
    if (Number.isInteger(room.currentIndex) && room.currentIndex !== currentQRef.current) {
      setCurrentQ(room.currentIndex);
      setSelectedOption(null);
      setWaitingStepSync(false);
      setQuestionStartTime(Date.now());
    }
    if (room.status === 'completed' && room.result) {
      applyFriendRoomResult(room.result);
    }
  });

  useRealtime('room:countdown', (payload) => {
    if (!activeFriendRoomId || payload?.roomId !== activeFriendRoomId) return;
    const sec = Math.max(1, Number(payload?.seconds) || 3);
    setFriendRoundReady(false);
    setPvpCountdown(sec);
  });

  useRealtime('room:question', (payload) => {
    if (!activeFriendRoomId || payload?.roomId !== activeFriendRoomId) return;
    const nextIdx = Number(payload?.index);
    setPvpCountdown(null);
    setFriendRoundReady(true);
    if (payload?.question && Number.isInteger(nextIdx)) {
      setQuestions((prev) => {
        const next = Array.isArray(prev) ? [...prev] : [];
        next[nextIdx] = payload.question;
        return next;
      });
    }
    if (Number.isInteger(nextIdx)) {
      setCurrentQ(nextIdx);
      setSelectedOption(null);
      setWaitingStepSync(false);
      setQuestionStartTime(Date.now());
    }
  });

  useRealtime('room:progress', (payload) => {
    if (!activeFriendRoomId || payload?.roomId !== activeFriendRoomId) return;
    if (payload?.side && payload.side !== mySideRef.current) {
      setOppAnsweredCount((prev) => Math.max(prev, (Number(payload.index) || 0) + 1));
    }
  });

  useRealtime('room:round', (payload) => {
    if (!activeFriendRoomId || payload?.roomId !== activeFriendRoomId) return;
    const isCh = (mySideRef.current || 'challenger') === 'challenger';
    if (payload?.hp) {
      setMyHp(isCh ? payload.hp.challenger : payload.hp.opponent);
      setOpponentHp(isCh ? payload.hp.opponent : payload.hp.challenger);
    }
    const lr = payload?.lastRound;
    const oppHitMe = lr && (isCh ? lr.opponentCorrect : lr.challengerCorrect);
    setWaitingStepSync(false);
    if (oppHitMe) {
      setBattleAnim('attack-opponent');
      dispatch('battle_attack', { target: 'opp' });
      play('battleAttack');
      setTimeout(() => {
        setBattleAnim('damage-mine');
        dispatch('battle_hit', { target: 'mine' });
        play('battleDamage');
        setTimeout(() => setBattleAnim(null), 400);
      }, 250);
    }
  });

  useRealtime('room:opponent_reconnecting', (payload) => {
    if (!activeFriendRoomId || payload?.roomId !== activeFriendRoomId) return;
    if (payload?.side && payload.side !== mySideRef.current) {
      const graceMs = Number(payload?.graceMs) || 20000;
      setOppAwayUntil(Number(payload?.deadlineAt) || Date.now() + graceMs);
    }
  });

  useRealtime('room:opponent_reconnected', (payload) => {
    if (!activeFriendRoomId || payload?.roomId !== activeFriendRoomId) return;
    if (payload?.side && payload.side !== mySideRef.current) {
      setOppAwayUntil(null);
      showToast('Đối thủ đã quay lại trận!', 'info');
    }
  });

  useRealtime('room:result', (payload) => {
    if (!activeFriendRoomId || payload?.roomId !== activeFriendRoomId) return;
    if (payload?.result) {
      applyFriendRoomResult(payload.result);
    }
  });

  // Poll dự phòng chỉ chạy khi socket KHÔNG kết nối
  const syncLiveFriendRoom = useCallback(async () => {
    if (!activeFriendRoomId) return true;
    const sinceParam = roomVersionRef.current ? `?since=${roomVersionRef.current}` : '';
    const res = await authFetch(`/api/arena/friend-room/${encodeURIComponent(activeFriendRoomId)}${sinceParam}`);
    if (res.status === 204) return true;
    if (!res.ok) return false;
    const data = await res.json();
    const room = data?.room;
    if (!room) return true;
    if (room.version != null) roomVersionRef.current = Number(room.version) || 0;

    const isCh = (room.mySide || mySideRef.current || 'challenger') === 'challenger';
    const oppObj = isCh ? room.opponent : room.challenger;
    setOppAnsweredCount(oppObj?.answeredCount || 0);

    const settled = room.liveBattle?.settledCount || 0;
    if (settled > 0) {
      setMyHp(isCh ? room.liveBattle.challengerHpPct : room.liveBattle.opponentHpPct);
      setOpponentHp(isCh ? room.liveBattle.opponentHpPct : room.liveBattle.challengerHpPct);
    }

    // Nếu đối thủ rời trận (forfeit) hoặc trận đã hoàn tất -> chuyển ngay sang màn kết quả!
    if (room.status === 'completed' && room.result) {
      const finalResult = room.result;
      const isWin = finalResult.winner === (room.mySide || 'challenger');
      const isDraw = finalResult.winner === 'draw';
      const br = finalResult.battleResult || {};
      const myBr = isCh ? br.challenger : br.opponent;
      const oppBr = isCh ? br.opponent : br.challenger;
      const myHpPct = Math.round((myBr?.hpPct ?? 1) * 100);
      const theirHpPct = Math.round((oppBr?.hpPct ?? 1) * 100);
      const myProfile = isCh ? finalResult.challengerProfile : finalResult.opponentProfile;
      const rewardMilk = isCh ? (finalResult.challengerRewardMilk || 0) : (finalResult.opponentRewardMilk || 0);
      const lpDelta = isCh ? (finalResult.challengerLpDelta || 0) : (finalResult.opponentLpDelta || 0);

      setMyHp(myHpPct);
      setOpponentHp(theirHpPct);
      if (myProfile) setArenaProfile(myProfile);
      setActiveFriendRoomId(null);
      setWaitingStepSync(false);
      setWaitingFriendFinish(false);
      if (finalResult.forfeitedBy) {
        showToast('Đối thủ đã rời trận — Bạn chiến thắng!', 'success');
      }
      setResult({
        mode: 'arena',
        matchId: finalResult.matchId,
        myScore: isCh ? finalResult.challengerScore : finalResult.opponentScore,
        theirScore: isCh ? finalResult.opponentScore : finalResult.challengerScore,
        myTime: Math.floor((Date.now() - (quizStartTimeRef.current || Date.now())) / 1000),
        theirTime: Math.round((oppBr?.totalTimeMs || 0) / 1000),
        myHpPct,
        theirHpPct,
        rewardMilk,
        lpDelta,
        hasTicket: finalResult.hasTicket,
        isBot: false,
        opponentId: arenaMatch?.opponentId || null,
        battleLog: br.log || [],
        isWin,
        isDraw,
        total: questionsLenRef.current,
      });
      setMode('result');
      // Sữa đấu trường do server ghi ledger → chỉ đọc lại ví, KHÔNG addXP (tránh cộng đôi)
      if (rewardMilk > 0) refreshWallet();
      play(isWin ? 'duelWin' : isDraw ? 'celebration' : 'duelLose');
      return true;
    }

    // Nếu cả 2 đã trả lời xong câu hiện tại (currentQ) -> diễn hoạt ảnh đòn đánh của đối thủ (nếu đối thủ đúng) rồi cùng qua câu mới!
    const qIdx = currentQRef.current;
    const totalQ = questionsLenRef.current;
    if (waitingStepSyncRef.current && settled >= qIdx + 1 && settledHandledRef.current < qIdx + 1) {
      settledHandledRef.current = qIdx + 1;
      const lr = room.liveBattle?.lastRound;
      const oppHitMe = lr && (isCh ? lr.opponentCorrect : lr.challengerCorrect);

      const advanceTurn = () => {
        setMyHp(isCh ? room.liveBattle.challengerHpPct : room.liveBattle.opponentHpPct);
        setOpponentHp(isCh ? room.liveBattle.opponentHpPct : room.liveBattle.challengerHpPct);
        setWaitingStepSync(false);
        if (qIdx < totalQ - 1) {
          setCurrentQ((prev) => prev + 1);
          setSelectedOption(null);
          setQuestionStartTime(Date.now());
        } else {
          finishQuiz(answersRef.current, timesRef.current);
        }
      };

      if (oppHitMe) {
        setBattleAnim('attack-opponent');
        dispatch('battle_attack', { target: 'opp' });
        play('battleAttack');
        setTimeout(() => {
          setBattleAnim('damage-mine');
          dispatch('battle_hit', { target: 'mine' });
          play('battleDamage');
          setTimeout(() => {
            setBattleAnim(null);
            advanceTurn();
          }, 450);
        }, 300);
      } else {
        advanceTurn();
      }
    }
    return true;
  }, [activeFriendRoomId, authFetch, arenaMatch?.opponentId, dispatch, play, showToast, refreshWallet]);

  usePoll(syncLiveFriendRoom, {
    interval: 5000,
    maxInterval: 15000,
    enabled: mode === 'arena' && Boolean(activeFriendRoomId) && !waitingFriendFinish && realtimeDegraded,
  });

  // Gửi lời mời giao hữu (0 vé) khi sảnh đã tải xong
  useEffect(() => {
    if (!pendingFriendlyInvite || loading || mode !== 'lobby' || matchmaking) return;
    const inv = pendingFriendlyInvite;
    setPendingFriendlyInvite(null);
    startArenaMatch(false, inv.id, inv.nickname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFriendlyInvite, loading, mode, matchmaking]);

  // Mở hộp xác nhận Đấu Bản sao số khi đi từ /duel?friendTwin=...
  useEffect(() => {
    if (!pendingTwinFriendId || loading || mode !== 'lobby' || matchmaking) return;
    const fid = pendingTwinFriendId;
    setPendingTwinFriendId(null);
    openFriendTwinConfirm(fid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingTwinFriendId, loading, mode, matchmaking]);

  // Báo luật chống gian lận (hạ giao hữu / 50% thưởng) — mỗi phòng 1 lần
  function notifyRoomRewardRule(room) {
    if (!room?.roomId) return;
    const key = `${room.roomId}:${room.downgradeReason || ''}:${room.rewardRatio ?? ''}`;
    if (rewardRuleNotifiedRef.current.has(key)) return;
    if (room.downgradeMessage) {
      rewardRuleNotifiedRef.current.add(key);
      showToast(room.downgradeMessage, 'info');
    } else if (room.hasTicket && Number(room.rewardRatio) > 0 && Number(room.rewardRatio) < 1) {
      rewardRuleNotifiedRef.current.add(key);
      showToast(`Trận có thưởng thứ 2 với người này hôm nay: nhận ${Math.round(Number(room.rewardRatio) * 100)}% LP & Sữa.`, 'info');
    }
  }

  // ── Enter Synchronized Friend Room Match ───────────────────
  function enterFriendRoomMatch(room) {
    roomVersionRef.current = Number(room.version) || 1;
    notifyRoomRewardRule(room);
    const mySide = room.mySide || 'challenger';
    const oppObj = mySide === 'challenger' ? room.opponent : room.challenger;
    const oppSnap = oppObj?.petSnapshot || {};
    const oppSpecies = PET_REGISTRY[oppSnap.speciesId] || PET_REGISTRY.cowdi;
    const oppImg = resolvePetImage(oppSnap.speciesId, oppSnap.evolution ?? 0);
    const quiz = Array.isArray(room.quizData) ? room.quizData : [];

    setActiveFriendRoomId(room.roomId);
    setFriendRoundReady(socketStatus !== 'connected');
    if (socketStatus === 'connected') {
      emitWithAck('room:join', { roomId: room.roomId }).catch(() => {});
    }
    setOppAnsweredCount(0);
    setWaitingFriendFinish(false);
    setWaitingStepSync(false);
    settledHandledRef.current = 0;
    answersRef.current = new Array(quiz.length).fill(-1);
    timesRef.current = new Array(quiz.length).fill(0);
    setPendingFriendRoom(null);
    setArenaMatch({
      isBot: false,
      isFriendRoom: true,
      mySide,
      opponentId: oppObj?.userId || null,
      displayName: oppObj?.displayName || 'Bạn bè',
      lp: oppObj?.lp || 0,
      tier: oppObj?.tier || 'bronze',
      petSnapshot: oppSnap,
    });
    setArenaHasTicket(Boolean(room.hasTicket));
    setQuestions(quiz);
    setAnswers(new Array(quiz.length).fill(-1));
    setQuestionTimes(new Array(quiz.length).fill(0));
    setCurrentQ(0);
    setSelectedOption(null);
    setQuizStartTime(Date.now());
    setQuestionStartTime(Date.now());
    setElapsed(0);
    setMyHp(100);
    setOpponentHp(100);
      setComboCount(0);
      setEnergy(0);
      setMySkillCooldown(0);
      setMyLowHpUsed(false);
      setOppEnergy(0);
      setOppCombo(0);
      setOppSkillCooldown(0);
      setOppLowHpUsed(false);
      setSkillBubble(null);
    setCloverSent(false);
    setDuelCategory('all');
    setDuelMessage(null);
    setChallengerNick(oppObj?.displayName || 'Bạn bè');
    setOpponentPet({
      speciesId: oppSnap.speciesId || 'cowdi',
      evolution: oppSnap.evolution ?? 0,
      group: oppSnap.group || oppSpecies?.group || 'farm',
      name: oppObj?.displayName || oppSpecies?.name || 'Bạn bè',
      emoji: oppSpecies?.emoji || '🐮',
      image: oppImg,
      element: oppSnap.element || oppSpecies?.element || 'neutral',
      skills: oppSnap.skills || {},
    });
    setMode('arena');
    setPvpCountdown(3);
  }

  async function cancelFriendRoomWait() {
    friendRoomCancelRef.current = true;
    const rId = pendingFriendRoom?.roomId;
    setPendingFriendRoom(null);
    setMatchmaking(false);
    if (rId) {
      try {
        await authFetch(`/api/arena/friend-room/${encodeURIComponent(rId)}/cancel`, { method: 'POST' });
      } catch { /* ignore */ }
    }
  }

  // ── Start Arena v2 Matchmaking (Ghép cặp 10-15s / Mời bạn / Luyện tập AI) ──
  async function startArenaMatch(useTicket = true, friendId = null, friendName = 'Bạn bè') {
    if (matchmaking) return;
    // Dùng helper ticketsEnforced()
    if (ticketsEnforced() && useTicket && (arenaProfile?.tickets || 0) <= 0) {
      showToast('Bạn đã hết vé đấu! Hãy học bài mới để nhận thêm vé hoặc Luyện tập AI.', 'warning');
      return;
    }
    const quiz = generateDuelQuiz(10, 'all');
    if (!quiz || quiz.length < 5) {
      showToast('Không đủ câu hỏi Đấu trường!', 'danger');
      return;
    }
    play('click');
    matchCancelRef.current = false;
    matchForceBotRef.current = false;
    friendRoomCancelRef.current = false;
    setShowFriendPicker(false);
    setActiveFriendRoomId(null);
    setMatchmaking(true);

    try {
      const petSnap = {
        speciesId: myPetInfo.speciesId || 'cowdi',
        evolution: myPetInfo.evolution ?? 0,
        skills: myPetInfo.skills || {},
        element: myPetInfo.element,
        group: myPetInfo.group,
      };

      // Luồng Mời bạn đồng bộ 2 người: tạo phòng -> chờ bạn bấm Đồng ý
      if (friendId) {
        const createRes = await authFetch('/api/arena/friend-room', {
          method: 'POST',
          body: JSON.stringify({
            friendId,
            hasTicket: useTicket,
            petInstanceId: petData?.activePetId || null,
          }),
        });
        const createData = await createRes.json();
        if (!createRes.ok || !createData?.room) {
          showToast(createData?.error || 'Không thể gửi lời mời thách đấu.', 'danger');
          setMatchmaking(false);
          return;
        }

        const roomId = createData.room.roomId;
        notifyRoomRewardRule(createData.room);
        setPendingFriendRoom({ roomId, friendName });

        // Chờ bạn đồng ý qua Socket.IO (tối đa 90s); chỉ fallback poll 5s nếu socket đang offline
        let inviteOutcome = null;
        if (socketStatus === 'connected') {
          inviteOutcome = await new Promise((resolve) => {
            const timeout = setTimeout(() => {
              if (friendInviteWaitResolveRef.current) friendInviteWaitResolveRef.current = null;
              resolve({ status: 'timeout' });
            }, 90000);

            const cancelCheck = setInterval(() => {
              if (friendRoomCancelRef.current) {
                clearInterval(cancelCheck);
                clearTimeout(timeout);
                friendInviteWaitResolveRef.current = null;
                resolve({ status: 'local_cancelled' });
              }
            }, 300);

            friendInviteWaitResolveRef.current = (payload) => {
              if (payload?.roomId !== roomId) return;
              clearInterval(cancelCheck);
              clearTimeout(timeout);
              friendInviteWaitResolveRef.current = null;
              resolve(payload);
            };
          });
        } else {
          for (let i = 0; i < 18; i++) {
            if (friendRoomCancelRef.current) {
              inviteOutcome = { status: 'local_cancelled' };
              break;
            }
            await new Promise((r) => setTimeout(r, 5000));
            if (friendRoomCancelRef.current) {
              inviteOutcome = { status: 'local_cancelled' };
              break;
            }
            const pollRes = await authFetch(`/api/arena/friend-room/${encodeURIComponent(roomId)}`);
            const pollData = await pollRes.json();
            if (!pollRes.ok || !pollData?.room) break;
            if (pollData.room.status !== 'pending') {
              inviteOutcome = { status: pollData.room.status, room: pollData.room };
              break;
            }
          }
        }

        if (inviteOutcome?.status === 'local_cancelled') {
          setMatchmaking(false);
          setPendingFriendRoom(null);
          return;
        }
        if (inviteOutcome?.status === 'accepted' && inviteOutcome?.room) {
          setMatchmaking(false);
          enterFriendRoomMatch(inviteOutcome.room);
          return;
        }
        if (inviteOutcome?.status === 'declined') {
          showToast(`${friendName} đã từ chối lời mời thách đấu.`, 'info');
          setMatchmaking(false);
          setPendingFriendRoom(null);
          return;
        }
        if (inviteOutcome?.status === 'cancelled') {
          setMatchmaking(false);
          setPendingFriendRoom(null);
          return;
        }

        showToast('Hết thời gian chờ bạn bè phản hồi.', 'warning');
        await cancelFriendRoomWait();
        return;
      }

      // Bước 3 Socket.IO: Khi Ghép cặp xếp hạng (useTicket) và PvP được mở, vào hàng đợi realtime (15s).
      // Khi PvP đang khóa với người dùng thường, nhảy thẳng xuống trận xếp hạng Bản sao số / Máy AI.
      if (useTicket) {
        let matchedRoom = null;

        if (canUsePvp && socketStatus === 'connected') {
          const joinAck = await emitWithAck('matchmaking:join', {
            petInstanceId: petData?.activePetId || null,
          });

          if (!joinAck.ok) {
            if (joinAck.error === 'already_queued') {
              showToast('Bạn đang tìm trận ở một tab khác! Vui lòng hoàn tất hoặc huỷ ở tab kia.', 'warning');
              setMatchmaking(false);
              return;
            }
            if (joinAck.error === 'no_tickets') {
              showToast('Bạn đã hết vé đấu! Hãy học bài mới để nhận thêm vé hoặc Luyện tập AI.', 'warning');
              setMatchmaking(false);
              return;
            }
            // Lỗi tạm thời khác (timeout/offline) -> rơi xuống Ghost Bot
          } else {
            const waitMs = Number(joinAck.data?.waitMs) || ARENA_CONFIG.MATCHMAKING_WAIT_MS || 15000;
            const deadlineMs = Date.now() + waitMs;
            setMatchWaitLeft(Math.ceil(waitMs / 1000));

            const outcome = await new Promise((resolve) => {
              matchQueueResolveRef.current = resolve;
              const uiTimer = setInterval(() => {
                if (matchCancelRef.current) {
                  clearInterval(uiTimer);
                  if (matchQueueResolveRef.current === resolve) {
                    matchQueueResolveRef.current = null;
                    resolve({ type: 'cancelled' });
                  }
                  return;
                }
                if (matchForceBotRef.current) {
                  clearInterval(uiTimer);
                  if (matchQueueResolveRef.current === resolve) {
                    matchQueueResolveRef.current = null;
                    emitWithAck('matchmaking:leave').catch(() => {});
                    resolve({ type: 'force_bot' });
                  }
                  return;
                }
                const remSec = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
                setMatchWaitLeft(remSec);
              }, 300);

              const safetyTimer = setTimeout(() => {
                clearInterval(uiTimer);
                if (matchQueueResolveRef.current === resolve) {
                  matchQueueResolveRef.current = null;
                  emitWithAck('matchmaking:leave').catch(() => {});
                  resolve({ type: 'timeout' });
                }
              }, waitMs + 2500);

              // Gói resolve để tự dọn timer ngay khi nhận matched/timeout từ server
              const origResolve = resolve;
              matchQueueResolveRef.current = (res) => {
                clearInterval(uiTimer);
                clearTimeout(safetyTimer);
                matchQueueResolveRef.current = null;
                origResolve(res);
              };
            });

            if (outcome?.type === 'matched' && outcome.room) {
              matchedRoom = outcome.room;
            }
          }
        }

        setMatchWaitLeft(0);
        if (matchCancelRef.current) {
          emitWithAck('matchmaking:leave').catch(() => {});
          setMatchmaking(false);
          return;
        }
        if (matchedRoom) {
          setMatchmaking(false);
          enterFriendRoomMatch(matchedRoom);
          return;
        }
      }

      // Chưa có người chơi thật (hoặc Luyện tập AI) -> vào trận server-side (/api/arena/match/start)
      await launchServerArenaMatch({
        mode: useTicket ? 'ranked' : 'practice',
        deductTicket: useTicket,
      });
    } catch (netErr) {
      showToast(formatArenaError(netErr, null, null), 'danger');
    }
    setMatchmaking(false);
    setMatchWaitLeft(0);
  }

  /**
   * Làm mới Bảng 3 Đối thủ (tối đa 5 lượt, tự hồi +1 lượt mỗi 30 phút).
   */
  async function handleRefreshChallengeBoard() {
    if (boardRefreshing) return;
    if (challengeBoard && challengeBoard.refreshesRemaining <= 0) {
      const waitText = boardRefillSec > 0 ? `Tự hồi +1 lượt sau ${formatMmSs(boardRefillSec)}.` : 'Đang hồi lượt, thử lại sau giây lát.';
      showToast(`Hết lượt làm mới! ${waitText}`, 'warning');
      return;
    }
    setBoardRefreshing(true);
    try {
      const res = await authFetch('/api/arena/challenge-board/refresh', {
        method: 'POST',
        body: JSON.stringify({ petInstanceId: petData?.activePetId || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error || 'Không thể làm mới đối thủ.', 'warning');
      } else if (Array.isArray(data?.slots)) {
        setChallengeBoard(data);
        showToast(`Đã làm mới 3 đối thủ! (Còn ${data.refreshesRemaining}/${data.dailyRefreshLimit} lượt · hồi 1 lượt/${data.regenMinutes || 30} phút)`, 'info');
      }
    } catch {
      showToast('Lỗi kết nối khi làm mới bảng đối thủ.', 'danger');
    } finally {
      setBoardRefreshing(false);
    }
  }

  /**
   * Chiến đấu ngay với 1 trong 3 đối thủ trên Bảng Thách đấu.
   */
  async function handleStartChallengeBoardMatch(slot) {
    if (!slot || matchmaking) return;
    if (ticketsEnforced() && arenaProfile && (arenaProfile.tickets || 0) <= 0) {
      showToast('Bạn đã hết vé Đấu trường! Hãy học bài mới để nhận thêm vé hoặc Đánh Boss (0 vé).', 'warning');
      return;
    }
    setMatchmaking(true);
    try {
      await launchServerArenaMatch({
        mode: 'challenge_board',
        slotIndex: slot.slotIndex,
        opponentId: slot.isAiFiller ? null : slot.opponentId,
        deductTicket: true,
      });
    } finally {
      setMatchmaking(false);
    }
  }

  /**
   * Khiêu chiến Boss Nguyên tố hôm nay (0 vé · 0 LP · mốc sát thương 30%/60%/100%).
   */
  async function handleStartBossMatch(bossTier) {
    if (matchmaking) return;
    setMatchmaking(true);
    try {
      await launchServerArenaMatch({
        mode: 'boss',
        bossTier,
        deductTicket: false,
      });
    } finally {
      setMatchmaking(false);
    }
  }

  /**
   * Dùng chung để khởi tạo trận đấu server-authoritative (ranked, practice, friend_twin, challenge_board, boss).
   */
  async function launchServerArenaMatch({
    mode: matchMode,
    friendId = null,
    slotIndex = undefined,
    opponentId = undefined,
    bossTier = undefined,
    deductTicket = false,
  }) {
    const clientRequestId = makeClientRequestId();
    const { res: startRes, data: startData, error: startErr } = await fetchWithRetry(
      () => authFetch('/api/arena/match/start', {
        method: 'POST',
        body: JSON.stringify({
          mode: matchMode,
          ...(friendId ? { friendId } : {}),
          ...(slotIndex !== undefined ? { slotIndex } : {}),
          ...(opponentId !== undefined ? { opponentId } : {}),
          ...(bossTier ? { bossTier } : {}),
          petInstanceId: petData?.activePetId || null,
          category: 'all',
          clientRequestId,
        }),
      }),
      { retries: 1, delays: [600] }
    );
    if (startErr || !startRes || !startRes.ok || !startData?.matchId) {
      showToast(formatArenaError(startErr, startRes, startData), 'danger');
      return false;
    }

    try {
      const opp = startData.opponent || {};
      const oppSnap = opp.petSnapshot || {};
      const oppSpecies = PET_REGISTRY[oppSnap.speciesId] || PET_REGISTRY.mushroom;
      const oppEvo = Math.max(0, Number(oppSnap.evolution ?? 0) || 0);
      const oppImg = resolvePetImage(oppSnap.speciesId, oppEvo);
      const totalQ = Number(startData.totalQuestions || 15);
      const initialQuestions = new Array(totalQ).fill(null);
      if (startData.question) initialQuestions[0] = startData.question;

      if (deductTicket && ticketsEnforced()) {
        setArenaProfile((prev) => prev ? { ...prev, tickets: Math.max(0, (prev.tickets || 0) - 1) } : prev);
      }

      if (startData.mode === 'boss' && startData.boss) {
        setBossBattleState({
          boss: startData.boss,
          bossTier: startData.boss.tier,
          bossHp: startData.boss.maxHp,
          bossMaxHp: startData.boss.maxHp,
          bossDamagePct: 0,
          totalDamageToBoss: 0,
          isExhausted: false,
          bossDefeated: false,
          reachedMilestones: [],
        });
      } else {
        setBossBattleState(null);
      }

      setServerMatchId(startData.matchId);
      setArenaMatch({
        ...opp,
        mode: startData.mode || matchMode,
        isBot: Boolean(startData.isBot),
        isBoss: startData.mode === 'boss',
        isDigitalTwin: Boolean(startData.isDigitalTwin || opp.isDigitalTwin),
        petSnapshot: oppSnap,
      });
      setArenaHasTicket(Boolean(startData.hasTicket));
      setQuestions(initialQuestions);
      setAnswers(new Array(totalQ).fill(-1));
      setQuestionTimes(new Array(totalQ).fill(0));
      setCurrentQ(0);
      setSelectedOption(null);
      setQuizStartTime(Date.now());
      setQuestionStartTime(Date.now());
      setElapsed(0);
      setMyHp(100);
      setOpponentHp(100);
      setComboCount(0);
      setEnergy(0);
      setSkillBubble(null);
      setCloverSent(false);
      setDuelCategory('all');
      setDuelMessage(null);
      setChallengerNick(opp.displayName || 'Đối thủ');
      setOpponentPet({
        speciesId: oppSnap.speciesId || 'mushroom',
        evolution: oppEvo,
        group: oppSnap.group || oppSpecies?.group || 'herb',
        name: opp.displayName || oppSpecies?.name || 'Đối thủ',
        emoji: oppSpecies?.emoji || '🍄',
        image: oppImg,
        element: oppSnap.element || oppSpecies?.element || 'earth',
        skills: oppSnap.skills || {},
      });
      setMode('arena');
      return true;
    } catch (uiErr) {
      console.error('Lỗi hiển thị trận đấu (launchServerArenaMatch):', uiErr);
      showToast('Lỗi hiển thị trận đấu, vui lòng thử lại.', 'danger');
      return false;
    }
  }

  // ── Mở hộp xác nhận Đấu Bản sao số bạn bè (FR-VIS-04) ──────
  async function openFriendTwinConfirm(friendId) {
    if (!friendId || matchmaking || friendTwinLoading) return;
    if (ticketsEnforced() && (arenaProfile?.tickets || 0) <= 0) {
      showToast('Bạn đã hết vé đấu! Hãy học bài mới để nhận thêm vé.', 'warning');
      return;
    }
    play('click');
    setFriendTwinLoading(true);
    try {
      const petParam = petData?.activePetId ? `?petInstanceId=${encodeURIComponent(petData.activePetId)}` : '';
      const res = await authFetch(`/api/arena/friend-twin/${encodeURIComponent(friendId)}/preview${petParam}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error || 'Không thể tải Bản sao số của bạn bè.', 'warning');
        return;
      }
      if (!data.canPlay) {
        showToast(`Bạn đã đấu đủ ${data.dailyLimit || 2} trận có thưởng với ${data.friendName || 'bạn này'} hôm nay.`, 'warning');
        return;
      }
      setShowFriendPicker(false);
      setFriendTwinPreview(data);
    } catch {
      showToast('Không kết nối được máy chủ.', 'danger');
    } finally {
      setFriendTwinLoading(false);
    }
  }

  async function confirmStartFriendTwin() {
    if (!friendTwinPreview?.friendId || matchmaking) return;
    const fid = friendTwinPreview.friendId;
    setFriendTwinPreview(null);
    setMatchmaking(true);
    try {
      await launchServerArenaMatch({
        mode: 'friend_twin',
        friendId: fid,
        deductTicket: true,
      });
    } catch (err) {
      showToast(formatArenaError(err, null, null), 'danger');
    } finally {
      setMatchmaking(false);
    }
  }

  // ── Claim Weekly Chest ──────────────────────────────────────
  async function handleClaimChest(chestId) {
    try {
      play('click');
      const res = await authFetch('/api/arena/claim-chest', {
        method: 'POST',
        body: JSON.stringify({ chestId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Đã mở rương! Nhận +${data.rewards.milk} Sữa${data.rewards.gem ? ` +${data.rewards.gem} Gem` : ''}${data.rewards.stoneShards ? ` +${data.rewards.stoneShards} Mảnh đá` : ''}!`, 'success');
        play('celebration');
        loadLobby();
      } else {
        showToast(data.error || 'Chưa đủ điều kiện mở rương.', 'warning');
      }
    } catch {
      showToast('Lỗi kết nối server.', 'danger');
    }
  }

  // ── Send Clover after Arena Match ───────────────────────────
  async function handleSendClover(receiverId) {
    if (!receiverId || cloverSent) return;
    try {
      play('click');
      const res = await authFetch('/api/arena/clover', {
        method: 'POST',
        body: JSON.stringify({ receiverId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCloverSent(true);
        showToast('Đã tặng cỏ ba lá 🍀 (+5 Sữa cho đối thủ)!', 'success');
      } else {
        showToast(data.error || 'Không thể tặng cỏ ba lá.', 'warning');
      }
    } catch {
      showToast('Lỗi kết nối.', 'danger');
    }
  }

  // ── Run battle animation sequence ───────────────────────────
  // Both pets can attack independently:
  //  - My pet attacks if I answer this question correctly
  //  - Opponent pet attacks if THEY answered this question correctly
  //    (in 'playing' mode, derived from challengerResults persisted by the creator;
  //     in 'creating' mode there is no real opponent so we mirror: opponent attacks when I miss)
  function runBattleAnimation(isCorrect, isCritical, questionIdx, callback, serverMeta = null) {
    const myElement = myPetInfo.element;
    const oppElement = opponentPet?.element || 'neutral';
    const challengerTurn = challengerResults[questionIdx];
    const oppAnsweredCorrectly = typeof challengerTurn === 'object'
      ? !!challengerTurn.correct
      : !!challengerTurn;
    // Was the challenger faster than ~3s on this question? Use their stored time for crit.
    const oppTime = (challengerTurn && typeof challengerTurn === 'object' && typeof challengerTurn.time === 'number')
      ? challengerTurn.time
      : null;
    const oppCritical = oppAnsweredCorrectly && oppTime !== null && oppTime < 3;

    clearTimeout(battleAnimTimeoutRef.current);

    const isServerAuthoritative = Boolean(serverMeta?.isServerAuthoritative);
    // Decide who attacks this turn
    const myPetAttacks = isCorrect;
    const oppPetAttacks = isServerAuthoritative
      ? Boolean(serverMeta.oppCorrect)
      : mode === 'playing'
        ? oppAnsweredCorrectly       // real challenger result
        : !isCorrect;                // creating mode mock

    // Scale damage to question count so HP=100 survives the full duel.
    // Budget total damage ≤ ~85% HP even when EVERY answer is a critical hit:
    //   max total per pet ≈ totalQ * critDmg ≤ 85
    const totalQ = Math.max(1, questions.length);
    const baseDmg = Math.max(2, Math.floor(70 / totalQ));
    const critDmg = Math.max(baseDmg + 1, Math.round(baseDmg * 1.4));

    const sequence = [];

    // Phase 1: My pet attacks (if I answered correctly)
    if (myPetAttacks) {
      sequence.push((next) => {
        setBattleAnim('attack-mine');
        dispatch(isCritical ? 'battle_crit' : 'battle_attack', { target: 'mine' });
        play('battleAttack');
        battleAnimTimeoutRef.current = setTimeout(() => {
          setBattleAnim('damage-opponent');
          dispatch('battle_hit', { target: 'opp' });
          setEffectClass(`effect-${myElement}`);
          const dmg = isServerAuthoritative && serverMeta?.myHit
            ? Number(serverMeta.myHit.damage || 0)
            : (isCritical ? critDmg : baseDmg);
          const myDodged = Boolean(serverMeta?.myHit?.dodged);
          const myBlocked = Boolean(serverMeta?.myHit?.blocked);
          if (isCritical) {
            play('battleCritical');
          } else {
            play('battleHit');
          }
          setDamagePopup({
            target: 'opponent',
            amount: dmg,
            label: myDodged ? '💨 Né đòn!' : myBlocked ? '🛡️ Chặn khiên!' : null,
            isCritical,
          });
          if (!activeFriendRoomId && !isServerAuthoritative) {
            setOpponentHp(prev => Math.max(0, prev - dmg));
          }
          battleAnimTimeoutRef.current = setTimeout(() => {
            setBattleAnim(null);
            setEffectClass(null);
            setDamagePopup(null);
            next();
          }, 500);
        }, 350);
      });
    }

    // Phase 2: Opponent pet attacks (if they answered correctly, or in creating mode if I was wrong)
    if (oppPetAttacks) {
      sequence.push((next) => {
        setBattleAnim('attack-opponent');
        dispatch(oppCritical ? 'battle_crit' : 'battle_attack', { target: 'opp' });
        play('battleAttack');
        battleAnimTimeoutRef.current = setTimeout(() => {
          setBattleAnim('damage-mine');
          dispatch('battle_hit', { target: 'mine' });
          setEffectClass(`effect-${oppElement}`);
          const oppDmg = isServerAuthoritative && serverMeta?.oppHit
            ? Number(serverMeta.oppHit.damage || 0)
            : (oppCritical ? critDmg : baseDmg);
          const oppDodged = Boolean(serverMeta?.oppHit?.dodged);
          const oppBlocked = Boolean(serverMeta?.oppHit?.blocked);
          const effectiveOppCrit = isServerAuthoritative ? Boolean(serverMeta?.oppCrit) : oppCritical;
          if (effectiveOppCrit) {
            play('battleCritical');
          } else {
            play('battleDamage');
          }
          setDamagePopup({
            target: 'mine',
            amount: oppDmg,
            label: oppDodged ? '💨 Né đòn!' : oppBlocked ? '🛡️ Chặn khiên!' : null,
            isCritical: effectiveOppCrit,
          });
          if (!activeFriendRoomId && !isServerAuthoritative) {
            setMyHp(prev => Math.max(0, prev - oppDmg));
          }
          battleAnimTimeoutRef.current = setTimeout(() => {
            setBattleAnim(null);
            setEffectClass(null);
            setDamagePopup(null);
            next();
          }, 500);
        }, 350);
      });
    }

    // If neither attacks (both missed), emit battle_dodge before advancing
    if (sequence.length === 0) {
      dispatch('battle_dodge', { target: 'both' });
      callback();
      return;
    }

    // Run sequence
    let idx = 0;
    function runNext() {
      if (idx >= sequence.length) {
        callback();
        return;
      }
      sequence[idx++](runNext);
    }
    runNext();
  }

  // ── Select an answer (battle version) ──────────────────────
  async function selectAnswer(optionIdx) {
    if (selectedOption !== null || submitting || (pvpCountdown !== null && pvpCountdown > 0)) return;
    if (mode === 'arena' && activeFriendRoomId && socketStatus === 'connected' && !friendRoundReady) return;
    setSelectedOption(optionIdx);

    const q = questions[currentQ];
    const hasKnownCorrectAnswer = Number.isInteger(q?.correct);
    let isCorrect = hasKnownCorrectAnswer ? optionIdx === q.correct : false;
    let answerTime = (Date.now() - (questionStartTime || Date.now())) / 1000;
    let isCritical = answerTime * 1000 < BATTLE.FAST_ANSWER_MS && isCorrect;
    let serverOppCorrect = null;
    let serverFinished = false;
    let serverMyHit = null;
    let serverOppHit = null;
    let serverOppCrit = false;

    // P0-3: Trận Đấu trường server-side -> gửi lựa chọn lên /answer (retry tối đa 3 lần khi lỗi mạng/5xx)
    if (mode === 'arena' && serverMatchId && !activeFriendRoomId) {
      const { res, data: ansData, error: ansErr } = await fetchWithRetry(
        () => authFetch(`/api/arena/match/${serverMatchId}/answer`, {
          method: 'POST',
          body: JSON.stringify({ questionIndex: currentQ, choice: optionIdx }),
        }),
        { retries: 3, delays: [500, 1000, 2000] }
      );
      if (ansErr || !res || !res.ok) {
        showToast(formatArenaError(ansErr, res, ansData), 'danger');
        setSelectedOption(null);
        return;
      }
      isCorrect = Boolean(ansData.correct);
      isCritical = Boolean(ansData.crit);
      answerTime = (Number(ansData.timeMs) || 3500) / 1000;
      serverOppCorrect = Boolean(ansData.oppCorrect);
      serverFinished = Boolean(ansData.finished);
      serverMyHit = ansData.myHit || null;
      serverOppHit = ansData.oppHit || null;
      serverOppCrit = Boolean(ansData.oppCrit);
      if (Number.isInteger(ansData.correctChoice)) {
        setQuestions((prev) => {
          const copy = [...prev];
          if (copy[currentQ]) {
            copy[currentQ] = { ...copy[currentQ], correct: ansData.correctChoice };
          }
          return copy;
        });
      }
      if (ansData.hp) {
        setMyHp(ansData.hp.me);
        setOpponentHp(ansData.hp.opp);
        if (ansData.finished && !ansData.boss) {
          if (ansData.hp.opp <= 0) showToast('🏆 Hạ gục đối thủ (KO)! Đang tổng kết trận...', 'success');
          else if (ansData.hp.me <= 0) showToast('💥 Pet của bạn đã hết HP! Đang tổng kết trận...', 'warning');
        }
      }
      if (ansData.boss) {
        const prevReached = bossBattleState?.reachedMilestones || [];
        const nextReached = ansData.boss.reachedMilestones || [];
        const newlyUnlocked = nextReached.filter((m) => !prevReached.includes(m));
        setBossBattleState((prev) => ({
          ...(prev || {}),
          ...ansData.boss,
        }));
        if (ansData.boss.bossDefeated) {
          showToast('🎉 HẠ GỤC BOSS! Chốt quà mốc 100%!', 'success');
        } else if (ansData.boss.playerDefeated) {
          showToast('💥 Pet của bạn đã hết HP! Đang tổng kết trận Đánh Boss...', 'warning');
        } else if (newlyUnlocked.length > 0) {
          showToast(`🎁 Vượt mốc ${newlyUnlocked[newlyUnlocked.length - 1]}% sát thương Boss!`, 'success');
        }
      }
      if (ansData.nextQuestion) {
        setQuestions((prev) => {
          const copy = [...prev];
          copy[currentQ + 1] = ansData.nextQuestion;
          return copy;
        });
      }
    }

    const newAnswers = [...answers];
    newAnswers[currentQ] = optionIdx;
    setAnswers(newAnswers);
    answersRef.current = newAnswers;

    // Track per-question time (seconds, 1 decimal)
    const newTimes = [...questionTimes];
    newTimes[currentQ] = Math.round(answerTime * 10) / 10;
    setQuestionTimes(newTimes);
    timesRef.current = newTimes;

    // Nếu đang ở Phòng Bạn bè đồng bộ -> gửi lựa chọn (choice) lên server chấm
    if (mode === 'arena' && activeFriendRoomId) {
      setWaitingStepSync(true);
      if (socketStatus === 'connected') {
        const ack = await emitWithAck('room:answer', {
          roomId: activeFriendRoomId,
          index: currentQ,
          choice: optionIdx,
        });
        if (!ack.ok && ack.error !== 'duplicate') {
          if (ack.error === 'not_current_question') {
            // Server chưa mở lượt hoặc vừa tự chốt câu khi hết giờ -> đồng bộ lại state, không bắn REST 400
            setSelectedOption(null);
            setWaitingStepSync(false);
            emitWithAck('room:join', { roomId: activeFriendRoomId }).catch(() => {});
            return;
          }
          // Fallback REST nếu ack lỗi tạm thời
          try {
            await authFetch(`/api/arena/friend-room/${encodeURIComponent(activeFriendRoomId)}/answer`, {
              method: 'POST',
              body: JSON.stringify({ questionIndex: currentQ, choice: optionIdx }),
            });
          } catch { /* ignore */ }
        }
      } else {
        try {
          const res = await authFetch(`/api/arena/friend-room/${encodeURIComponent(activeFriendRoomId)}/answer`, {
            method: 'POST',
            body: JSON.stringify({
              questionIndex: currentQ,
              choice: optionIdx,
            }),
          });
          const d = res.ok ? await res.json() : null;
          const r = d?.room;
          if (r) {
            const isCh = (r.mySide || arenaMatch?.mySide || 'challenger') === 'challenger';
            const oppObj = isCh ? r.opponent : r.challenger;
            setOppAnsweredCount(oppObj?.answeredCount || 0);
            const settled = r.liveBattle?.settledCount || 0;
            if (settled > 0) {
              setMyHp(isCh ? r.liveBattle.challengerHpPct : r.liveBattle.opponentHpPct);
              setOpponentHp(isCh ? r.liveBattle.opponentHpPct : r.liveBattle.challengerHpPct);
            }
            if (r.liveBattle?.lastRound && r.liveBattle.lastRound.q === currentQ + 1) {
              isCorrect = isCh
                ? Boolean(r.liveBattle.lastRound.challengerCorrect)
                : Boolean(r.liveBattle.lastRound.opponentCorrect);
            }
          }
        } catch {
          // ignore network blip
        }
      }
    }

    const isSkillMatchClient = (specialty, category) => {
      if (!specialty || !category) return false;
      const s = String(specialty).toLowerCase();
      const c = String(category).toLowerCase();
      return c === s || c.includes(s) || s.includes(c);
    };

    const showPetSkillBubble = (side, petSkill) => {
      if (!petSkill) return;
      setSkillBubble({ side, text: `✨ ${petSkill.nameVi}`, effectType: petSkill.effectType });
      if (side === 'mine' && petSkill.effectType === 'heal' && !activeFriendRoomId) {
        const healPct = Math.max(5, Math.round((petSkill.effectVal || 0.15) * 100));
        setMyHp(prev => Math.min(100, prev + healPct));
        setDamagePopup({ target: 'mine', amount: `+${healPct} HP`, isHeal: true });
      }
      setTimeout(() => setSkillBubble(prev => (prev?.side === side ? null : prev)), 1400);
    };

    if (isCorrect) {
      const nextCombo = comboCount + 1;
      const nextEnergy = Math.min(5, energy + 1);
      setComboCount(nextCombo);
      setEnergy(nextEnergy);
      play('correct');

      // Kiểm tra hiển thị nhãn trigger v0.2 trên đầu pet
      const petSkill = myPetInfo.evolution >= 1 ? PET_SKILLS[myPetInfo.speciesId] : null;
      if (petSkill?.activation && mySkillCooldown <= 0) {
        const trig = petSkill.activation.trigger;
        let triggered = false;
        if (trig === 'energy_full' && nextEnergy >= (petSkill.activation.value || 5)) {
          triggered = true;
          setEnergy(0);
        } else if (trig === 'combo_streak' && nextCombo >= (petSkill.activation.value || 3)) {
          triggered = true;
          setComboCount(0);
        } else if (trig === 'fast_answer' && answerTime * 1000 <= (petSkill.activation.value || ARENA_CONFIG.FAST_ANSWER_TRIGGER_MS || 5000)) {
          triggered = true;
        } else if (trig === 'skill_match' && isSkillMatchClient(petSkill.specialty, q?.category)) {
          triggered = true;
        }
        if (triggered) {
          if (petSkill.activation.cooldown_turns) {
            setMySkillCooldown(petSkill.activation.cooldown_turns);
          }
          showPetSkillBubble('mine', petSkill);
        } else if (mySkillCooldown > 0) {
          setMySkillCooldown(c => Math.max(0, c - 1));
        }
      } else if (mySkillCooldown > 0) {
        setMySkillCooldown(c => Math.max(0, c - 1));
      }
    } else {
      setComboCount(0);
      if (mySkillCooldown > 0) setMySkillCooldown(c => Math.max(0, c - 1));
      play('wrong');
    }

    // Kiểm tra trigger đối thủ (hiển thị skill đối thủ trên sân; không dùng Math.random ở client)
    const challengerTurn = challengerResults[currentQ];
    const oppCorrect = mode === 'playing'
      ? (typeof challengerTurn === 'object' ? !!challengerTurn.correct : !!challengerTurn)
      : (serverOppCorrect !== null ? serverOppCorrect : !isCorrect);
    const oppSkill = opponentPet?.evolution >= 1 ? PET_SKILLS[opponentPet.speciesId] : null;
    if (oppCorrect && oppSkill?.activation && oppSkillCooldown <= 0) {
      const nextOppCombo = oppCombo + 1;
      const nextOppEnergy = Math.min(5, oppEnergy + 1);
      setOppCombo(nextOppCombo);
      setOppEnergy(nextOppEnergy);
      const oTrig = oppSkill.activation.trigger;
      let oTriggered = false;
      if (oTrig === 'energy_full' && nextOppEnergy >= (oppSkill.activation.value || 5)) {
        oTriggered = true;
        setOppEnergy(0);
      } else if (oTrig === 'combo_streak' && nextOppCombo >= (oppSkill.activation.value || 3)) {
        oTriggered = true;
        setOppCombo(0);
      } else if (oTrig === 'skill_match' && isSkillMatchClient(oppSkill.specialty, q?.category)) {
        oTriggered = true;
      }
      if (oTriggered) {
        if (oppSkill.activation.cooldown_turns) setOppSkillCooldown(oppSkill.activation.cooldown_turns);
        setTimeout(() => showPetSkillBubble('opponent', oppSkill), 450);
      }
    } else {
      if (!oppCorrect) setOppCombo(0);
      if (oppSkillCooldown > 0) setOppSkillCooldown(c => Math.max(0, c - 1));
    }

    // Run battle animation, then advance (nếu đang ở Phòng Bạn bè đồng bộ thì chờ đối thủ xong cùng câu mới qua câu kế)
    runBattleAnimation(isCorrect, isCritical, currentQ, () => {
      if (mode === 'arena' && activeFriendRoomId) {
        return; // useEffect poll (800ms) sẽ chuyển câu ngay khi settledCount >= currentQ + 1
      }
      if (!serverFinished && currentQ < questions.length - 1) {
        setCurrentQ(prev => prev + 1);
        setSelectedOption(null);
        setQuestionStartTime(Date.now());
      } else {
        finishQuiz(newAnswers, newTimes);
      }
    }, {
      isServerAuthoritative: mode === 'arena' && Boolean(serverMatchId) && !activeFriendRoomId,
      oppCorrect: serverOppCorrect,
      myHit: serverMyHit,
      oppHit: serverOppHit,
      oppCrit: serverOppCrit,
    });
  }

  // ── Finish quiz ─────────────────────────────────────────────
  async function finishQuiz(finalAnswers, finalTimes) {
    setSubmitting(true);
    clearInterval(timerRef.current);
    const time = Math.floor((Date.now() - quizStartTime) / 1000);
    const qTimes = Array.isArray(finalTimes) ? finalTimes : questionTimes;

    if (mode === 'creating') {
      // Score locally (we know correct answers)
      const score = finalAnswers.reduce((s, a, i) => s + (a === questions[i].correct ? 1 : 0), 0);
      try {
        const res = await authFetch('/api/duel', {
          method: 'POST',
          body: JSON.stringify({
            quizData: questions,
            answers: finalAnswers,
            time,
            questionTimes: qTimes,
            category: setupCategory,
            message: setupMessage.trim() || null,
            ...(friendOpponent?.id ? { opponentId: friendOpponent.id } : {}),
          }),
        });
        const data = await res.json();
        if (data.ok) {
          setResult({
            mode: 'created',
            score,
            total: questions.length,
            time,
            challengeId: data.challengeId,
            isFriendDuel: Boolean(data.isFriendDuel || friendOpponent?.id),
          });
          setFriendOpponent(null);
          setMode('result');
          const milk = data.milkEarned ?? (score * 5);
          addXP(milk);
          if (data.wallet && typeof syncWallet === 'function') {
            syncWallet(data.wallet);
          }
          play('celebration');
        } else {
          showToast(data.error || 'Lỗi tạo thách đấu.', 'danger');
          setMode('lobby');
        }
      } catch {
        showToast('Lỗi kết nối server.', 'danger');
        setMode('lobby');
      }
    } else if (mode === 'playing') {
      try {
        const res = await authFetch(`/api/duel/${activeDuelId}/join`, {
          method: 'POST',
          body: JSON.stringify({ answers: finalAnswers, time, questionTimes: qTimes }),
        });
        const data = await res.json();
        if (data.ok) {
          const isWin = data.winnerId === user.id;
          const isDraw = !data.winnerId;
          const myHpPct = data.opponentHpPct != null ? data.opponentHpPct : (100 - (data.challengerScore || 0) * 10);
          const theirHpPct = data.challengerHpPct != null ? data.challengerHpPct : (100 - (data.opponentScore || 0) * 10);
          setMyHp(myHpPct);
          setOpponentHp(theirHpPct);
          setResult({
            mode: 'played',
            myScore: data.opponentScore,
            theirScore: data.challengerScore,
            myTime: time,
            theirTime: data.challengerTime,
            myPoints: myHpPct,
            theirPoints: theirHpPct,
            myHpPct,
            theirHpPct,
            battleLog: data.battleLog || [],
            breakdown: data.breakdown || [],
            winnerId: data.winnerId,
            isWin,
            isDraw,
            total: questions.length,
          });
          setMode('result');
          const milk = data.milkEarned ?? (data.opponentScore * 5);
          addXP(milk);
          if (data.wallet && typeof syncWallet === 'function') {
            syncWallet(data.wallet);
          }
          play(isWin ? 'duelWin' : isDraw ? 'celebration' : 'duelLose');
        } else {
          showToast(data.error || 'Lỗi nộp bài.', 'danger');
          setMode('lobby');
        }
      } catch {
        showToast('Lỗi kết nối server.', 'danger');
        setMode('lobby');
      }
    } else if (mode === 'arena') {
      try {
        const chAnswersBool = finalAnswers.map((a, i) => Boolean(questions[i]) && a === questions[i].correct);
        const chTimesMs = qTimes.map((sec) => Math.round((Number(sec) || 3) * 1000));

        // Nếu đang ở phòng mời bạn đồng bộ 2 người
        if (activeFriendRoomId) {
          const subRes = await authFetch(`/api/arena/friend-room/${encodeURIComponent(activeFriendRoomId)}/submit`, {
            method: 'POST',
            body: JSON.stringify({ answers: chAnswersBool, times: chTimesMs }),
          });
          let roomPayload = await subRes.json();
          if (!subRes.ok) {
            showToast(roomPayload?.error || 'Lỗi nộp bài phòng đấu.', 'danger');
            setMode('lobby');
            return;
          }

          if (roomPayload.waitingOpponent) {
            setWaitingFriendFinish(true);
            for (let i = 0; i < 90; i++) {
              await new Promise((r) => setTimeout(r, 1200));
              const sinceParam = roomVersionRef.current ? `?since=${roomVersionRef.current}` : '';
              const pollRes = await authFetch(`/api/arena/friend-room/${encodeURIComponent(activeFriendRoomId)}${sinceParam}`);
              if (pollRes.status === 204) continue;
              const pollData = await pollRes.json().catch(() => ({}));
              if (pollRes.ok && pollData?.room) {
                const rm = pollData.room;
                if (rm.version != null) roomVersionRef.current = Number(rm.version) || 0;
                const isChPoll = (rm.mySide || arenaMatch?.mySide || 'challenger') === 'challenger';
                const oppPoll = isChPoll ? rm.opponent : rm.challenger;
                setOppAnsweredCount(oppPoll?.answeredCount || 0);
                if (rm.status === 'completed' && rm.result) {
                  roomPayload = rm;
                  break;
                }
              }
            }
            setWaitingFriendFinish(false);
          }

          const finalResult = roomPayload.result;
          if (!finalResult) {
            showToast('Đối thủ chưa hoàn thành kịp thời gian.', 'warning');
            setMode('lobby');
            setActiveFriendRoomId(null);
            return;
          }

          const mySide = roomPayload.mySide || arenaMatch?.mySide || 'challenger';
          const isCh = mySide === 'challenger';
          const isWin = finalResult.winner === mySide;
          const isDraw = finalResult.winner === 'draw';
          const br = finalResult.battleResult || {};
          const myBr = isCh ? br.challenger : br.opponent;
          const oppBr = isCh ? br.opponent : br.challenger;
          const myHpPct = Math.round((myBr?.hpPct ?? 1) * 100);
          const theirHpPct = Math.round((oppBr?.hpPct ?? 1) * 100);
          const myProfile = isCh ? finalResult.challengerProfile : finalResult.opponentProfile;
          const rewardMilk = isCh ? (finalResult.challengerRewardMilk || 0) : (finalResult.opponentRewardMilk || 0);
          const lpDelta = isCh ? (finalResult.challengerLpDelta || 0) : (finalResult.opponentLpDelta || 0);

          setMyHp(myHpPct);
          setOpponentHp(theirHpPct);
          if (myProfile) setArenaProfile(myProfile);
          setActiveFriendRoomId(null);

          setResult({
            mode: 'arena',
            matchId: finalResult.matchId,
            myScore: isCh ? finalResult.challengerScore : finalResult.opponentScore,
            theirScore: isCh ? finalResult.opponentScore : finalResult.challengerScore,
            myTime: time,
            theirTime: Math.round((oppBr?.totalTimeMs || 35000) / 1000),
            myHpPct,
            theirHpPct,
            rewardMilk,
            lpDelta,
            hasTicket: finalResult.hasTicket,
            isBot: false,
            opponentId: arenaMatch?.opponentId || null,
            battleLog: br.log || [],
            isWin,
            isDraw,
            total: questions.length,
          });
          setMode('result');
          // Sữa đấu trường do server ghi ledger → chỉ đọc lại ví, KHÔNG addXP (tránh cộng đôi)
          if (rewardMilk > 0) refreshWallet();
          play(isWin ? 'duelWin' : isDraw ? 'celebration' : 'duelLose');
          setSubmitting(false);
          return;
        }

        const { res, data, error: finErr } = await fetchWithRetry(
          () => authFetch(`/api/arena/match/${serverMatchId}/finish`, {
            method: 'POST',
          }),
          { retries: 3, delays: [500, 1000, 2000] }
        );
        if (finErr || !res || !res.ok || !data?.matchId) {
          showToast(formatArenaError(finErr, res, data), 'danger');
          setMode('lobby');
          setSubmitting(false);
          return;
        }
        try {
          const isWin = data.winner === 'challenger';
          const isDraw = data.winner === 'draw';
          const br = data.battleResult || {};
          const myHpPct = Math.round((br.challenger?.hpPct ?? 1) * 100);
          const theirHpPct = Math.round((br.opponent?.hpPct ?? 1) * 100);
          setMyHp(myHpPct);
          setOpponentHp(theirHpPct);

          if (data.updatedProfile) {
            setArenaProfile(data.updatedProfile);
          }
          if (data.wallet && typeof syncWallet === 'function') {
            syncWallet(data.wallet);
          }

          setResult({
            mode: data.mode === 'boss' ? 'boss' : 'arena',
            arenaMode: data.mode,
            matchId: data.matchId,
            myScore: data.challengerScore,
            theirScore: data.opponentScore,
            myTime: time,
            theirTime: Math.round((br.opponent?.totalTimeMs || 35000) / 1000),
            myHpPct,
            theirHpPct,
            rewardMilk: data.rewardMilk || 0,
            lpDelta: data.challengerLpDelta || 0,
            hasTicket: data.hasTicket,
            isBot: Boolean(arenaMatch?.isBot),
            isDigitalTwin: Boolean(data.isDigitalTwin || arenaMatch?.isDigitalTwin),
            opponentId: arenaMatch?.opponentId || null,
            bossResult: data.bossResult || null,
            bossInfo: bossBattleState?.boss || bossStatus?.boss || null,
            battleLog: br.log || data.battleLog || [],
            isWin,
            isDraw,
            total: questions.length,
          });
          setMode('result');
          play(isWin ? 'duelWin' : isDraw ? 'celebration' : 'duelLose');
        } catch (uiErr) {
          console.error('Lỗi hiển thị kết quả Đấu trường (finishQuiz):', uiErr);
          showToast('Lỗi hiển thị trận đấu, vui lòng thử lại.', 'danger');
          setMode('lobby');
        }
      } catch {
        showToast('Lỗi kết nối máy chủ Đấu trường.', 'danger');
        setMode('lobby');
      }
    }
    setSubmitting(false);
  }

  // ── Play an open duel ───────────────────────────────────────
  async function playDuel(duelId) {
    try {
      const res = await authFetch(`/api/duel/${duelId}`);
      const data = await res.json();
      if (data?.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        setAnswers(new Array(data.questions.length).fill(-1));
        setQuestionTimes(new Array(data.questions.length).fill(0));
        setCurrentQ(0);
        setSelectedOption(null);
        setQuizStartTime(Date.now());
        setQuestionStartTime(Date.now());
        setElapsed(0);
        setActiveDuelId(duelId);
        setMyHp(100);
        setOpponentHp(100);
        setBattleAnim(null);
        setEffectClass(null);
        setDamagePopup(null);
        setComboCount(0);
        // Store challenger's per-question results for battle animation
        setChallengerResults(data.challengerResults || []);
        setDuelCategory(data.category || 'all');
        setDuelMessage(data.message || null);
        setChallengerNick(data.challengerNick || null);
        setChallengerTotalTime(typeof data.challengerTime === 'number' ? data.challengerTime : null);
        // Use challenger's pet as opponent
        if (data.challengerPet?.speciesId) {
          const cSpecies = PET_REGISTRY[data.challengerPet.speciesId];
          const cImg = resolvePetImage(data.challengerPet.speciesId, data.challengerPet.evolution);
          setOpponentPet({
            speciesId: data.challengerPet.speciesId,
            evolution: data.challengerPet.evolution || 0,
            group: cSpecies?.group || 'farm',
            name: data.challengerPet.customName || cSpecies?.name || 'Đối thủ',
            emoji: cSpecies?.emoji || '🐾',
            image: cImg,
            element: cSpecies?.element || 'neutral',
          });
        } else {
          setOpponentPet({ speciesId: null, evolution: 0, group: 'farm', name: 'Đối thủ', emoji: '🐾', image: null, element: 'neutral' });
        }
        setMode('playing');
      } else {
        showToast('Thách đấu không khả dụng.', 'danger');
      }
    } catch {
      showToast('Lỗi kết nối server.', 'danger');
    }
  }

  // Đóng tab / tải lại trang KHÔNG xử thua ngay: socket ngắt → server giữ chỗ 20 giây,
  // tải lại kịp thì tự vào lại (sessionStorage), quá 20 giây mới xử thua.

  // ── Return to lobby ─────────────────────────────────────────
  function backToLobby() {
    if (mode === 'arena' && activeFriendRoomId) {
      // eslint-disable-next-line no-alert
      const ok = window.confirm('Rời trận bây giờ sẽ bị xử thua. Bạn chắc chắn muốn rời?');
      if (!ok) return;
      const rId = activeFriendRoomId;
      const viaRest = () => authFetch(`/api/arena/friend-room/${encodeURIComponent(rId)}/forfeit`, {
        method: 'POST',
        keepalive: true,
      }).catch(() => {});
      if (socketStatus === 'connected') {
        emitWithAck('room:leave', { roomId: rId }).then((r) => { if (!r?.ok) viaRest(); }).catch(viaRest);
      } else {
        viaRest();
      }
      showToast('Bạn đã rời trận đấu nên bị xử thua!', 'warning');
    }
    setActiveFriendRoomId(null);
    setWaitingStepSync(false);
    setWaitingFriendFinish(false);
    setMode('lobby');
    setResult(null);
    setQuestions([]);
    setAnswers([]);
    setCurrentQ(0);
    setSelectedOption(null);
    setActiveDuelId(null);
    loadLobby();
  }

  // My pet emoji (for lobby)
  const myPetEmoji = myPetInfo.emoji;

  // ── Not logged in ───────────────────────────────────────────
  if (!user) {
    return (
      <div className="text-center py-5 fade-in">
        <div className="fs-1 mb-3 emoji-big"><Icon name="swords" size={44} /></div>
        <h2 className="fw-bold">Đấu trường Pet</h2>
        <p className="text-muted">Đăng nhập để thách đấu với người chơi khác!</p>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  //  RENDER: SETUP MODE (pre-create)
  // ═══════════════════════════════════════════════════════════
  if (mode === 'setup') {
    const msgLen = setupMessage.length;
    return (
      <div className="fade-in">
        {friendOpponent && (
          <div className="alert alert-info py-2 px-3 small mb-3 d-flex justify-content-between align-items-center">
            <div>
              ⚔️ Thách đấu giao hữu với <strong>{friendOpponent.nickname}</strong> (không cộng/trừ LP)
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary py-0"
              onClick={() => setFriendOpponent(null)}
            >
              Huỷ chỉ định
            </button>
          </div>
        )}
        <div className="d-flex align-items-center mb-3">
          <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => { play('click'); setMode('lobby'); }}>
            ← Quay lại
          </button>
          <h5 className="fw-bold mb-0"><Icon name="swords" size={20} /> Tạo thách đấu</h5>
        </div>

        {/* Số câu hỏi */}
        <div className="card shadow-sm mb-3">
          <div className="card-body py-3">
            <div className="fw-bold small mb-2"><Icon name="note" size={16} /> Số câu hỏi</div>
            <div className="d-flex gap-2">
              {QUESTION_COUNT_OPTIONS.map(n => (
                <button
                  key={n}
                  type="button"
                  className={`btn flex-grow-1 fw-bold ${setupCount === n ? 'btn-cowdi-primary' : 'btn-outline-secondary'}`}
                  onClick={() => { play('click'); setSetupCount(n); }}
                >
                  {n} câu
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chủ đề */}
        <div className="card shadow-sm mb-3">
          <div className="card-body py-3">
            <div className="fw-bold small mb-2"><Icon name="target" size={16} /> Chủ đề</div>
            <div className="d-flex flex-wrap gap-2">
              {CATEGORY_KEYS.map(key => {
                const info = CATEGORY_INFO[key];
                const active = setupCategory === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`btn btn-sm ${active ? 'btn-cowdi-primary' : 'btn-outline-secondary'}`}
                    onClick={() => { play('click'); setSetupCategory(key); }}
                  >
                    <Emoji e={info.icon} size={16} /> {info.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Lời nhắn */}
        <div className="card shadow-sm mb-3">
          <div className="card-body py-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold small"><Icon name="chat" size={16} /> Lời nhắn thách đấu (tuỳ chọn)</span>
              <span className={`small ${msgLen > MESSAGE_MAX ? 'text-danger' : 'text-muted'}`}>
                {msgLen}/{MESSAGE_MAX}
              </span>
            </div>
            <textarea
              className="form-control"
              rows={3}
              maxLength={MESSAGE_MAX}
              placeholder="Vd: Đến đây nào newbie! 😎"
              value={setupMessage}
              onChange={(e) => setSetupMessage(e.target.value)}
            />
          </div>
        </div>

        <button
          className="btn btn-cowdi-primary w-100 py-3 fw-bold"
          onClick={startCreate}
          disabled={msgLen > MESSAGE_MAX}
        >
          <Icon name="rocket" size={18} /> Bắt đầu thách đấu
        </button>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  //  RENDER: BATTLE MODE (creating / playing / arena)
  // ═══════════════════════════════════════════════════════════
  if (mode === 'creating' || mode === 'playing' || mode === 'arena') {
    const q = questions[currentQ];
    const progress = ((currentQ) / questions.length) * 100;
    const elementTheme = ELEMENT_THEME[myPetInfo.element] || ELEMENT_THEME.neutral;
    const oppTheme = ELEMENT_THEME[opponentPet?.element || 'earth'] || ELEMENT_THEME.neutral;
    const catInfo = CATEGORY_INFO[duelCategory] || CATEGORY_INFO.all;

    const hpColor = (hp) => hp > 50 ? '#2ECC71' : hp > 25 ? '#F39C12' : '#E74C3C';
    const energyPct = Math.min(100, Math.round((energy / 5) * 100));

    if (mode === 'arena' && pvpCountdown !== null && pvpCountdown > 0) {
      const oppTierInfo = LEAGUES[arenaMatch?.tier] || LEAGUES.bronze;
      return (
        <div className="arena-page-container fade-in">
          <div className="card shadow-lg border-0 mx-auto my-4 p-4 text-center" style={{ maxWidth: 620, borderRadius: 24, background: 'linear-gradient(135deg, #fffdf7 0%, #f0f9ff 100%)' }}>
            <div className="badge bg-success bg-opacity-10 text-success px-3 py-2 mb-3 fw-bold" style={{ fontSize: '0.9rem' }}>
              ⚔️ GHÉP PHÒNG THÀNH CÔNG — CHUẨN BỊ ĐẤU!
            </div>
            <div className="d-flex align-items-center justify-content-around gap-3 my-3">
              <div className="text-center" style={{ flex: 1 }}>
                <div className="mx-auto mb-2" style={{ width: 96, height: 96 }}>
                  <PetAvatar
                    speciesId={myPetInfo.speciesId}
                    evolution={myPetInfo.evolution ?? 0}
                    size={96}
                    alt={myPetInfo.name}
                  />
                </div>
                <div className="fw-bold">{user?.displayName || 'Bạn'}</div>
                <div className="small text-muted">{myPetInfo.name}</div>
              </div>

              <div className="text-center px-2">
                <div className="fw-black text-danger" style={{ fontSize: '1.5rem', letterSpacing: 2 }}>VS</div>
                <div
                  key={pvpCountdown}
                  className="fw-bold text-primary mt-1"
                  style={{ fontSize: '3.6rem', lineHeight: 1 }}
                >
                  {pvpCountdown}
                </div>
                <div className="small text-muted mt-1">Bắt đầu sau...</div>
              </div>

              <div className="text-center" style={{ flex: 1 }}>
                <div className="mx-auto mb-2" style={{ width: 96, height: 96 }}>
                  <PetAvatar
                    speciesId={opponentPet?.speciesId || 'cowdi'}
                    evolution={opponentPet?.evolution ?? 0}
                    size={96}
                    alt={opponentPet?.name || 'Đối thủ'}
                  />
                </div>
                <div className="fw-bold">{challengerNick || opponentPet?.name || 'Đối thủ'}</div>
                <div className="small text-muted">{oppTierInfo.icon} {oppTierInfo.name}</div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="arena-page-container fade-in">
        {friendOpponent && (
          <div className="alert alert-info py-2 px-3 small mb-3 d-flex justify-content-between align-items-center">
            <div>
              ⚔️ Thách đấu giao hữu với <strong>{friendOpponent.nickname}</strong> (không cộng/trừ LP)
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary py-0"
              onClick={() => setFriendOpponent(null)}
            >
              Huỷ chỉ định
            </button>
          </div>
        )}

        {mode === 'arena' && oppAwayUntil && (
          <div className="alert alert-warning py-2 px-3 small mb-2 d-flex align-items-center gap-2" role="status">
            <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            <span>
              Đối thủ đang mất kết nối. Giữ chỗ thêm <strong>{oppAwayLeft}s</strong> — không quay lại thì bạn thắng.
            </span>
          </div>
        )}

        {/* ── Top Bar ── */}
        <div className="arena-topbar">
          <div className="arena-topbar-left">
            <button
              type="button"
              className="arena-back-btn"
              title="Quay lại sảnh"
              onClick={() => { play('click'); backToLobby(); }}
            >
              ←
            </button>
            <div className="arena-title-wrap">
              <h5>
                {mode === 'arena'
                  ? (bossBattleState
                      ? `👹 Đánh Boss: ${bossBattleState.boss?.nameVi || 'Boss Nguyên tố'}`
                      : arenaMatch?.isFriendRoom
                      ? (arenaHasTicket ? 'Đấu Bạn bè (1 vé)' : 'Đấu Bạn bè (Giao hữu)')
                      : arenaMatch?.isDigitalTwin
                        ? 'Đấu Bản sao số (1 vé · 50%)'
                        : (arenaHasTicket ? 'Đấu trường Xếp hạng' : 'Đấu trường Luyện tập AI'))
                  : mode === 'creating'
                    ? 'Tạo thách đấu'
                    : 'Thách đấu'}
              </h5>
              <p className="arena-subtitle">
                Chủ đề: {catInfo.label} · Câu {currentQ + 1}/{questions.length}
                {arenaMatch?.isFriendRoom
                  ? (waitingStepSync
                      ? ` · ⏳ Đang chờ đối thủ chọn câu ${currentQ + 1}...`
                      : ` · Đối thủ: ${oppAnsweredCount}/${questions.length}`)
                  : ''}
              </p>
            </div>
          </div>

          <div className="arena-topbar-right">
            {comboCount >= 1 && (
              <div className="arena-combo-chip">
                🔥 Combo x{comboCount}
              </div>
            )}
            <div className="arena-timer-chip">
              <Icon name="timer" size={14} /> {elapsed}s
            </div>
            {(q?.speak || q?.audioText) && (
              <button
                type="button"
                className="arena-sound-btn"
                title="Nghe phát âm"
                onClick={() => playQuestionAudio(q.speak || q.audioText, 0.9, false)}
              >
                <Icon name="sound" size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="progress mb-3" style={{ height: 5, borderRadius: 4 }}>
          <div className="progress-bar bg-success" style={{ width: `${progress}%`, transition: 'width 0.3s' }}></div>
        </div>

        {/* ── Sân Đấu Đồi Cỏ Mây Trời ── */}
        <div className="arena-battlefield">
          <div className="arena-sun"></div>
          <div className="arena-cloud arena-cloud-1"></div>
          <div className="arena-cloud arena-cloud-2"></div>

          <div className="arena-hill-opponent"></div>
          <div className="arena-hill-mine"></div>

          {/* Element effect overlay */}
          {effectClass && <div className={`battle-effect ${effectClass}`}></div>}
          {damagePopup?.isCritical && <div className="battle-effect effect-critical"></div>}

          {/* Opponent HUD Card */}
          {(() => {
            const oppSkill = (opponentPet?.evolution || 0) >= 1 ? PET_SKILLS[opponentPet?.speciesId] : null;
            const oppTrig = oppSkill?.activation?.trigger;
            let oppBadge = '';
            if (oppSkill) {
              if (oppSkillCooldown > 0) oppBadge = `Hồi ${oppSkillCooldown}L`;
              else if (oppTrig === 'combo_streak') oppBadge = `${oppCombo}/${oppSkill.activation.value || 3} câu`;
              else if (oppTrig === 'energy_full') oppBadge = `NL ${oppEnergy}/${oppSkill.activation.value || 5}`;
              else if (oppTrig === 'fast_answer') oppBadge = `≤${Math.round((oppSkill.activation.value || 5000) / 1000)}s`;
              else if (oppTrig === 'skill_match') oppBadge = 'Sở trường';
              else if (oppTrig === 'low_hp') oppBadge = oppLowHpUsed ? 'Đã dùng' : 'HP ≤30%';
            }
            return (
              <div className="arena-hud-card arena-hud-opponent">
                <div className="arena-hud-header">
                  <div className="arena-pet-title">
                    <span>{opponentPet?.name || 'Đối thủ'}</span>
                    <span className="arena-elem-badge" style={{ backgroundColor: oppTheme.color }}>
                      {ELEMENT_COLORS[opponentPet?.element || 'earth']?.name || 'Đất'}
                    </span>
                  </div>
                  <span className="arena-pet-level">C{(opponentPet?.evolution || 0) + 1}</span>
                </div>
                <div className="arena-bar-wrap">
                  <span className="arena-bar-label">HP</span>
                  <div className="arena-bar-track" style={{ position: 'relative' }}>
                    <div className="arena-hp-fill" style={{ width: `${opponentHp}%`, backgroundColor: hpColor(opponentHp) }}></div>
                    {bossBattleState && [30, 60, 100].map((m) => {
                      const reached = (bossBattleState.reachedMilestones || []).includes(m);
                      // Mốc bào X% máu Boss tương ứng vị trí (100 - X)% tính từ trái thanh HP còn lại
                      const leftPct = 100 - m;
                      return (
                        <span
                          key={m}
                          title={`Mốc ${m}% sát thương`}
                          className={`arena-boss-milestone-tick ${reached ? 'is-reached' : ''}`}
                          style={{ left: `${leftPct}%` }}
                        >
                          {reached ? '🎁' : ''}
                        </span>
                      );
                    })}
                  </div>
                  <span className="arena-bar-val">
                    {bossBattleState ? `${bossBattleState.bossHp}/${bossBattleState.bossMaxHp}` : `${opponentHp}/100`}
                  </span>
                </div>
                {bossBattleState && (
                  <div className="d-flex align-items-center justify-content-between gap-1 mt-1 flex-nowrap" style={{ fontSize: '0.68rem' }}>
                    <span className="fw-bold text-warning-emphasis text-nowrap">
                      ⚡ {bossBattleState.bossDamagePct}%
                    </span>
                    <div className="d-flex gap-1 flex-nowrap">
                      {[30, 60, 100].map((m) => {
                        const hit = (bossBattleState.reachedMilestones || []).includes(m);
                        return (
                          <span
                            key={m}
                            className={`badge ${hit ? 'bg-warning text-dark' : 'bg-light text-muted border'}`}
                            style={{ fontSize: '0.6rem', padding: '1px 4px' }}
                          >
                            {hit ? '✓' : ''}{m}%
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
                {oppSkill ? (
                  <div className="arena-skill-chip" title={oppSkill.descVi}>
                    <span className="arena-skill-name">✨ {oppSkill.nameVi}</span>
                    <span className={`arena-skill-badge is-opponent ${oppSkillCooldown > 0 ? 'is-cooldown' : ''}`}>{oppBadge}</span>
                  </div>
                ) : (
                  <div className="arena-skill-chip">
                    <span className="arena-skill-name text-muted">🥚 Chưa mở kỹ năng</span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* My Pet HUD Card */}
          {(() => {
            const mySkill = (myPetInfo.evolution || 0) >= 1 ? PET_SKILLS[myPetInfo.speciesId] : null;
            const myTrig = mySkill?.activation?.trigger;
            let myBadge = '';
            if (mySkill) {
              if (mySkillCooldown > 0) myBadge = `Hồi ${mySkillCooldown}L`;
              else if (myTrig === 'combo_streak') myBadge = `${comboCount}/${mySkill.activation.value || 3} câu`;
              else if (myTrig === 'energy_full') myBadge = `NL ${energy}/${mySkill.activation.value || 5}`;
              else if (myTrig === 'fast_answer') myBadge = `≤${Math.round((mySkill.activation.value || 5000) / 1000)}s`;
              else if (myTrig === 'skill_match') myBadge = 'Sở trường';
              else if (myTrig === 'low_hp') myBadge = myLowHpUsed ? 'Đã dùng' : 'HP ≤30%';
            }
            return (
              <div className="arena-hud-card arena-hud-mine">
                <div className="arena-hud-header">
                  <div className="arena-pet-title">
                    <span>{myPetInfo.name}</span>
                    <span className="arena-elem-badge" style={{ backgroundColor: elementTheme.color }}>
                      {ELEMENT_COLORS[myPetInfo.element]?.name || 'Vô'}
                    </span>
                  </div>
                  <span className="arena-pet-level">C{(myPetInfo.evolution || 0) + 1}</span>
                </div>
                <div className="arena-bar-wrap">
                  <span className="arena-bar-label">HP</span>
                  <div className="arena-bar-track">
                    <div className="arena-hp-fill" style={{ width: `${myHp}%`, backgroundColor: hpColor(myHp) }}></div>
                  </div>
                  <span className="arena-bar-val">{myHp}/100</span>
                </div>
                {bossBattleState?.isExhausted && (
                  <div className="badge bg-warning-subtle text-dark border border-warning mt-1 w-100" style={{ fontSize: '0.7rem' }}>
                    😓 Suy yếu (−30% sát thương · vẫn trả lời tiếp!)
                  </div>
                )}
                {mySkill ? (
                  <div className="arena-skill-chip" title={mySkill.descVi}>
                    <span className="arena-skill-name">✨ {mySkill.nameVi}</span>
                    <span className={`arena-skill-badge ${mySkillCooldown > 0 ? 'is-cooldown' : ''}`}>{myBadge}</span>
                  </div>
                ) : (
                  <div className="arena-skill-chip">
                    <span className="arena-skill-name text-muted">🥚 Chưa mở kỹ năng</span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* My Pet Avatar & Trigger Bubble */}
          <div className={`arena-pet-wrapper arena-pet-mine ${
            skillBubble?.side === 'mine' ? 'has-skill-active anim-skill-cast' : ''
          } ${
            battleAnim === 'attack-mine' ? 'anim-attack-mine' :
            battleAnim === 'damage-mine' ? 'anim-damage' :
            myHp <= 0 ? 'anim-faint' : ''
          }`}>
            {skillBubble?.side === 'mine' && (
              <div className={`arena-skill-trigger-bubble ${
                skillBubble.effectType === 'heal' ? 'is-heal' :
                skillBubble.effectType === 'shield' ? 'is-shield' : ''
              }`}>{skillBubble.text}</div>
            )}
            {damagePopup?.target === 'mine' && (
              <div className={`arena-damage-pop ${damagePopup.isHeal ? 'is-heal' : ''}`}>
                {damagePopup.label || (damagePopup.isHeal ? damagePopup.amount : `-${damagePopup.amount}`)}
              </div>
            )}
            <div className="pet-render-slot position-relative d-flex align-items-center justify-content-center">
              {activePet?.cosmetics?.effect && (
                <PetAura
                  effectId={activePet.cosmetics.effect}
                  speciesId={myPetInfo.speciesId || 'cowdi'}
                  stage={myPetInfo.evolution || 0}
                  layer="behind"
                  petSize={120}
                />
              )}
              <div style={{ position: 'relative', zIndex: 2 }}>
                {myPetInfo.speciesId ? (
                  <PetAvatar
                    ref={myPetRef}
                    petId={myPetInfo.speciesId}
                    stage={(myPetInfo.evolution || 0) + 1}
                    group={myPetInfo.group}
                    bond={bondOf(myPetInfo.skills)}
                    topSkill={topSkillOf(myPetInfo.skills)}
                    mode="battle"
                    targetFacing="right"
                    canvasBubble={false}
                    fallbackSrc={myPetImage || undefined}
                    alt={myPetInfo.name}
                  />
                ) : (
                  <div className="pet-emoji-lg emoji-big"><Emoji e={myPetInfo.emoji} size={96} /></div>
                )}
              </div>
              {activePet?.cosmetics?.effect && (
                <PetAura
                  effectId={activePet.cosmetics.effect}
                  speciesId={myPetInfo.speciesId || 'cowdi'}
                  stage={myPetInfo.evolution || 0}
                  layer="front"
                  petSize={120}
                />
              )}
            </div>
          </div>

          {/* Opponent Pet Avatar & Trigger Bubble */}
          <div className={`arena-pet-wrapper arena-pet-opponent ${
            skillBubble?.side === 'opponent' ? 'has-skill-active anim-skill-cast' : ''
          } ${
            battleAnim === 'attack-opponent' ? 'anim-attack-opponent' :
            battleAnim === 'damage-opponent' ? 'anim-damage' :
            opponentHp <= 0 ? 'anim-faint' : ''
          }`}>
            {skillBubble?.side === 'opponent' && (
              <div className={`arena-skill-trigger-bubble ${
                skillBubble.effectType === 'heal' ? 'is-heal' :
                skillBubble.effectType === 'shield' ? 'is-shield' : ''
              }`}>{skillBubble.text}</div>
            )}
            {damagePopup?.target === 'opponent' && (
              <div className={`arena-damage-pop ${damagePopup.isHeal ? 'is-heal' : ''}`}>
                {damagePopup.label || (damagePopup.isHeal ? damagePopup.amount : `${damagePopup.isCritical ? '💥 ' : ''}-${damagePopup.amount}`)}
              </div>
            )}
            <div className="pet-render-slot">
              {opponentPet?.speciesId ? (
                <PetAvatar
                  ref={oppPetRef}
                  petId={opponentPet.speciesId}
                  stage={(opponentPet.evolution || 0) + 1}
                  group={opponentPet.group}
                  mode="battle"
                  targetFacing="left"
                  canvasBubble={false}
                  fallbackSrc={opponentPet.image || undefined}
                  alt={opponentPet.name}
                />
              ) : (
                <div className="pet-emoji-lg emoji-big"><Emoji e={opponentPet?.emoji || '🐾'} size={96} /></div>
              )}
            </div>
          </div>
        </div>

        {/* ── Khối Câu Hỏi (Trái) & 4 Đáp Án Lớn 2x2 (Phải) ── */}
        {waitingFriendFinish ? (
          <div className="cowdi-card p-4 text-center border border-primary bg-light my-2">
            <div className="fw-bold fs-5 mb-1">⏳ Bạn đã hoàn thành {questions.length}/{questions.length} câu!</div>
            <div className="text-muted small">
              Đang chờ đối thủ trả lời xong ({oppAnsweredCount}/{questions.length} câu)... Kết quả sẽ hiện ngay khi cả hai hoàn tất.
            </div>
          </div>
        ) : (
        <div className="arena-qa-desktop">
          <div className="arena-question-card">
            <div className="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap">
              <span className="arena-q-category-tag">
                {(CATEGORY_INFO[q?.category] || { label: q?.category || 'CÂU HỎI' }).label.toUpperCase()}
              </span>
              {(q?.speak || q?.audioText) && (
                <button
                  type="button"
                  className={`btn btn-sm rounded-pill px-3 fw-bold ${
                    q?.category === 'listening' ? 'btn-primary' : 'btn-outline-primary'
                  }`}
                  onClick={() => playQuestionAudio(q.speak || q.audioText, 0.9, false)}
                >
                  <Icon name="sound" size={14} />{' '}
                  {audioSpeaking
                    ? 'Đang đọc...'
                    : q?.category === 'listening'
                      ? 'Nghe câu hỏi'
                      : 'Nghe'}
                </button>
              )}
            </div>
            {audioBlockedHint && (q?.speak || q?.audioText) && (
              <div className="small text-primary fw-semibold mb-2">
                🔊 Trình duyệt chặn tự phát — chạm nút <strong>Nghe câu hỏi</strong> để nghe nhé!
              </div>
            )}
            <div className="arena-q-word">
              {q?.word || q?.question}
            </div>
            {q?.word && q?.question && q.word !== q.question && (
              <p className="arena-q-subtext">{q.question}</p>
            )}
          </div>

          <div className="arena-options-grid">
            {(q?.options || []).map((opt, idx) => {
              let optClass = 'arena-option-btn';
              const hasKnownCorrect = Number.isInteger(q?.correct);
              if (selectedOption !== null) {
                if (hasKnownCorrect) {
                  if (idx === q.correct) optClass += ' opt-correct';
                  else if (idx === selectedOption && idx !== q.correct) optClass += ' opt-wrong';
                } else if (idx === selectedOption) {
                  optClass += ' opt-selected';
                }
              }
              return (
                <button
                  key={`${currentQ}-${idx}`}
                  type="button"
                  className={optClass}
                  onClick={() => selectAnswer(idx)}
                  disabled={selectedOption !== null}
                >
                  <span className="arena-option-key">{String.fromCharCode(65 + idx)}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  //  RENDER: BATTLE RESULT MODE
  // ═══════════════════════════════════════════════════════════
  if (mode === 'result' && result) {
    const league = LEAGUES[myStats.league] || LEAGUES.bronze;
    const elementTheme = ELEMENT_THEME[myPetInfo.element] || ELEMENT_THEME.neutral;

    if (result.mode === 'boss' && result.bossResult) {
      const br = result.bossResult;
      const tierCfg = ARENA_CONFIG.BOSS?.TIERS?.[br.bossTier] || ARENA_CONFIG.BOSS?.TIERS?.normal;
      const defeated = br.damagePct >= 100;
      const playerKnockedOut = !defeated && (result.myHpPct ?? 100) <= 0;
      const bossName = result.bossInfo?.nameVi || 'Boss Nguyên tố';
      return (
        <div className="arena-result-screen fade-in" style={{ overflowY: 'auto', height: 'auto' }}>
          <div className="cowdi-card p-3 p-sm-4 text-center mx-auto" style={{ maxWidth: 520, width: '100%' }}>
            <div className="fs-1 mb-1">{defeated ? '🎉' : playerKnockedOut ? '💥' : br.highestMilestonePct > 0 ? '🎁' : '⚔️'}</div>
            <h4 className={`fw-bold mb-1 ${defeated ? 'text-success' : playerKnockedOut ? 'text-danger' : 'text-primary'}`}>
              {defeated
                ? 'HẠ GỤC BOSS THÀNH CÔNG!'
                : playerKnockedOut
                  ? 'THẤT BẠI — TỔNG KẾT ĐÁNH BOSS'
                  : 'HOÀN TẤT TRẬN ĐÁNH BOSS'}
            </h4>
            <div className="text-muted small mb-3">
              {bossName} · Cấp <strong>{tierCfg?.labelVi || br.bossTier}</strong> · Đúng {result.myScore}/{result.total} câu
            </div>

            <div className="p-3 rounded-3 bg-light border mb-3">
              <div className="d-flex justify-content-between small fw-bold mb-1">
                <span>⚡ Tổng sát thương gây lên Boss</span>
                <span className="text-danger">{br.damagePct}% ({br.damageRaw} HP)</span>
              </div>
              <div className="progress mb-2" style={{ height: 10 }}>
                <div
                  className="progress-bar bg-warning"
                  style={{ width: `${Math.min(100, br.damagePct)}%` }}
                />
              </div>
              <div className="d-flex justify-content-between gap-2 mt-2">
                {(tierCfg?.milestones || []).map((m) => {
                  const unlocked = (br.reachedMilestones || []).includes(m.pct);
                  return (
                    <div
                      key={m.pct}
                      className={`flex-fill p-2 rounded border small ${unlocked ? 'bg-warning-subtle border-warning fw-bold' : 'bg-white text-muted'}`}
                    >
                      <div>{unlocked ? '🎁' : '🔒'} {m.pct}%</div>
                      <div style={{ fontSize: '0.72rem' }}>
                        {m.milk}🥛{m.shards > 0 ? ` · ${m.shards}🧩` : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mb-3">
              {br.deltaMilk > 0 || br.deltaShards > 0 ? (
                <div className="d-flex justify-content-center gap-2 flex-wrap">
                  {br.deltaMilk > 0 && <span className="badge bg-primary fs-6">+{br.deltaMilk} Sữa 🥛</span>}
                  {br.deltaShards > 0 && <span className="badge bg-info text-dark fs-6">+{br.deltaShards} Mảnh đá 🧩</span>}
                  {br.autoCombinedStones > 0 && (
                    <span className="badge bg-success fs-6">✨ Tự gộp +{br.autoCombinedStones} Đá nguyên tố 🪨</span>
                  )}
                </div>
              ) : (
                <div className="small text-muted">
                  {br.isPracticeOnly
                    ? 'Chế độ Luyện tập · Bạn đã nhận đủ quà Boss hôm nay!'
                    : br.highestMilestonePct === 0
                      ? 'Chưa chạm mốc 30% HP Boss — hãy đổi pet khắc hệ hoặc nâng cấp pet rồi thử lại!'
                      : 'Bạn đã nhận phần quà tương đương ở lượt trước trong ngày.'}
                </div>
              )}
              <div className="small text-muted mt-2">
                Quà Boss hôm nay: <strong>{br.claimedMilk}/{br.maxDailyMilk} 🥛</strong> · <strong>{br.claimedShards}/{br.maxDailyShards} 🧩</strong>
                {' · '}Kỷ lục hôm nay: <strong>{br.bestDamagePct}%</strong>
              </div>
            </div>

            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button
                type="button"
                className="btn btn-cowdi-primary fw-bold"
                onClick={() => handleStartBossMatch(br.bossTier)}
              >
                👹 Đánh lại ({tierCfg?.labelVi})
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={backToLobby}
              >
                ← Về Sảnh Đấu trường
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (result.mode === 'created') {
      return (
        <div className="text-center fade-in py-4">
          <div className="fs-1 mb-2 emoji-big"><Icon name="swords" size={44} /></div>
          <h3 className="fw-bold">Thách đấu đã tạo!</h3>
          <div className="card shadow-sm mx-auto mt-3" style={{ maxWidth: 340 }}>
            <div className="card-body">
              {/* Battle Pet Display */}
              <div className="mb-2 d-flex justify-content-center">
                {myPetInfo.speciesId ? (
                  <PetAvatar
                    ref={resultMyPetRef}
                    petId={myPetInfo.speciesId}
                    stage={(myPetInfo.evolution || 0) + 1}
                    group={myPetInfo.group}
                    bond={bondOf(myPetInfo.skills)}
                    topSkill={topSkillOf(myPetInfo.skills)}
                    mode="battle"
                    canvasBubble={false}
                    fallbackSrc={myPetImage || undefined}
                    alt={myPetInfo.name}
                    style={{ width: 88, maxWidth: 88, maxHeight: 96 }}
                  />
                ) : (
                  <div className="fs-1 emoji-big"><Emoji e={myPetInfo.emoji} size={44} /></div>
                )}
              </div>
              <h4 className="fw-bold">{result.score}/{result.total}</h4>
              <div className="mb-2">
                <div className="d-flex justify-content-center align-items-center gap-2">
                  <span className="small text-muted">HP còn lại:</span>
                  <div className="hp-bar" style={{ width: 100 }}>
                    <div className="hp-bar-fill" style={{
                      width: `${myHp}%`,
                      backgroundColor: myHp > 50 ? '#2ECC71' : myHp > 25 ? '#F39C12' : '#E74C3C'
                    }}></div>
                  </div>
                  <span className="small fw-bold">{myHp}%</span>
                </div>
              </div>
              <p className="text-muted mb-1"><Icon name="timer" size={16} /> {result.time}s</p>
              <p className="text-muted small">Đang chờ đối thủ chấp nhận...</p>
              <div className="d-flex justify-content-center gap-2 mt-2">
                <span className="badge bg-primary">+{result.score * 5} Sữa 🥛</span>
                <span className="badge bg-info text-dark">+5 LP</span>
              </div>
            </div>
          </div>
          <button className="btn btn-cowdi-primary mt-4" onClick={backToLobby}>
            ← Quay về đấu trường
          </button>
        </div>
      );
    }

    // Played result — VS battle result (Gọn 1 màn hình)
    const skillLogCount = Array.isArray(result.battleLog)
      ? result.battleLog.filter(e => e.type === 'skill').length
      : 0;
    return (
      <div className="arena-result-screen fade-in">
        {/* Header + Rewards inline */}
        <div className="arena-result-header">
          <div className="d-flex align-items-center justify-content-center gap-2">
            <span className="emoji-big">
              {result.isWin ? <Icon name="party" size={28} /> : result.isDraw ? <Icon name="handshake" size={28} /> : <Icon name="sad" size={28} />}
            </span>
            <h4 className="fw-bold mb-0" style={{ color: result.isWin ? '#2ECC71' : result.isDraw ? '#F39C12' : '#E74C3C' }}>
              {result.isWin ? 'CHIẾN THẮNG!' : result.isDraw ? 'HÒA!' : 'THẤT BẠI!'}
            </h4>
          </div>
          <div className="d-flex justify-content-center align-items-center gap-2 flex-wrap mt-2">
            {result.mode === 'arena' ? (
              <>
                {result.hasTicket ? (
                  <span className="badge bg-primary">+{result.rewardMilk} Sữa 🥛</span>
                ) : (
                  <span className="badge bg-secondary">Đấu luyện tập (0 vé)</span>
                )}
                <span className={`badge ${result.lpDelta >= 0 ? 'bg-info text-dark' : 'bg-danger'}`}>
                  {result.lpDelta >= 0 ? `+${result.lpDelta}` : result.lpDelta} LP
                </span>
                {result.isDigitalTwin && (
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                    🤖 Bản sao số (50%)
                  </span>
                )}
                {!result.isBot && result.opponentId && (
                  <button
                    type="button"
                    className={`btn btn-sm py-0 px-2 ${cloverSent ? 'btn-success' : 'btn-outline-success'}`}
                    style={{ fontSize: '0.75rem' }}
                    disabled={cloverSent}
                    onClick={() => handleSendClover(result.opponentId)}
                  >
                    🍀 {cloverSent ? 'Đã tặng cỏ!' : 'Tặng cỏ (+5 🥛)'}
                  </button>
                )}
              </>
            ) : (
              <>
                <span className="badge bg-primary">+{result.myScore * 5} Sữa 🥛</span>
                <span className="badge bg-info text-dark">
                  +{result.isWin ? 30 : result.isDraw ? 15 : 5} LP
                </span>
              </>
            )}
          </div>
        </div>

        {/* Compact VS Comparison */}
        <div className="arena-result-vs">
          {/* My pet */}
          <div className="text-center">
            <div className="mb-1 d-flex justify-content-center">
              {myPetInfo.speciesId ? (
                <PetAvatar
                  ref={resultMyPetRef}
                  petId={myPetInfo.speciesId}
                  stage={(myPetInfo.evolution || 0) + 1}
                  group={myPetInfo.group}
                  bond={bondOf(myPetInfo.skills)}
                  topSkill={topSkillOf(myPetInfo.skills)}
                  mode="battle"
                  canvasBubble={false}
                  fallbackSrc={myPetImage || undefined}
                  alt={myPetInfo.name}
                  style={{ width: 56, maxWidth: 56, maxHeight: 60 }}
                />
              ) : (
                <div className="emoji-big"><Emoji e={myPetInfo.emoji} size={32} /></div>
              )}
            </div>
            <div className="fw-bold text-truncate" style={{ fontSize: '0.8rem' }}>{myPetInfo.name}</div>
            <div className="hp-bar mx-auto my-1" style={{ width: '90%', height: 6 }}>
              <div className="hp-bar-fill" style={{
                width: `${myHp}%`,
                backgroundColor: myHp > 50 ? '#2ECC71' : myHp > 25 ? '#F39C12' : '#E74C3C'
              }}></div>
            </div>
            <div className="d-flex justify-content-center align-items-center gap-1" style={{ fontSize: '0.78rem' }}>
              <span className={`fw-bold ${result.isWin ? 'text-success' : ''}`}>{result.myScore}/{result.total}</span>
              <span className="text-muted">·</span>
              <span className="text-muted"><Icon name="timer" size={12} /> {result.myTime}s</span>
            </div>
          </div>

          <div className="fw-bold text-muted" style={{ fontSize: '0.85rem' }}>VS</div>

          {/* Opponent pet */}
          <div className="text-center">
            <div className="mb-1 d-flex justify-content-center">
              {opponentPet?.speciesId ? (
                <PetAvatar
                  ref={resultOppPetRef}
                  petId={opponentPet.speciesId}
                  stage={(opponentPet.evolution || 0) + 1}
                  group={opponentPet.group}
                  mode="battle"
                  canvasBubble={false}
                  fallbackSrc={opponentPet.image || undefined}
                  alt={opponentPet.name}
                  style={{ width: 56, maxWidth: 56, maxHeight: 60 }}
                />
              ) : (
                <div className="emoji-big"><Emoji e={opponentPet?.emoji || '🐾'} size={32} /></div>
              )}
            </div>
            <div className="fw-bold text-truncate mx-auto" style={{ fontSize: '0.8rem', maxWidth: 120 }}>
              {challengerNick || opponentPet?.name || 'Đối thủ'}
            </div>
            <div className="hp-bar mx-auto my-1" style={{ width: '90%', height: 6 }}>
              <div className="hp-bar-fill" style={{
                width: `${opponentHp}%`,
                backgroundColor: opponentHp > 50 ? '#2ECC71' : opponentHp > 25 ? '#F39C12' : '#E74C3C'
              }}></div>
            </div>
            <div className="d-flex justify-content-center align-items-center gap-1" style={{ fontSize: '0.78rem' }}>
              <span className={`fw-bold ${!result.isWin && !result.isDraw ? 'text-success' : ''}`}>{result.theirScore}/{result.total}</span>
              <span className="text-muted">·</span>
              <span className="text-muted"><Icon name="timer" size={12} /> {result.theirTime}s</span>
            </div>
          </div>
        </div>

        {/* Server Battle Log (v2) or Per-question breakdown — Internal scroll */}
        {Array.isArray(result.battleLog) && result.battleLog.length > 0 ? (
          <div className="arena-result-log-card">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <h6 className="fw-bold mb-0" style={{ fontSize: '0.85rem' }}>⚔️ Nhật ký trận đấu (Server v2)</h6>
              {skillLogCount > 0 && (
                <span className="badge bg-success-subtle text-success" style={{ fontSize: '0.68rem' }}>
                  ✨ {skillLogCount} Skill
                </span>
              )}
            </div>
            <div className="arena-result-log-list">
              {result.battleLog.map((entry, idx) => {
                const isMine = result.mode === 'arena'
                  ? entry.side === 'challenger'
                  : entry.side === 'opponent';
                return (
                  <div key={idx} className={`py-1 border-bottom ${entry.type === 'skill' ? 'bg-success-subtle px-1 rounded' : ''}`}>
                    <span className={`badge me-1 ${entry.type === 'skill' ? 'bg-success' : 'bg-secondary'}`}>C{entry.q}</span>
                    <span className={isMine ? 'text-primary fw-bold' : 'text-danger fw-bold'}>
                      {isMine ? 'Bạn' : 'Đối thủ'}
                    </span>
                    {entry.type === 'miss' && ' trả lời sai (hụt đòn)'}
                    {entry.type === 'attack' && (
                      <>
                        {entry.crit && <span className="text-danger fw-bold"> [CRIT]</span>}
                        {entry.dodged && <span className="text-info"> [Né đòn]</span>}
                        {entry.blocked && <span className="text-warning"> [Chặn khiên]</span>}
                        {!entry.dodged && !entry.blocked && ` gây ${entry.damage} sát thương`}
                        {entry.burnApplied && ' (gây bỏng)'}
                        {entry.stunApplied && ' (gây choáng)'}
                        {entry.lifesteal > 0 && ` (hút ${entry.lifesteal} HP)`}
                      </>
                    )}
                    {entry.type === 'skill' && entry.skill && (
                      <span className="text-success fw-bold">
                        {' '}✨ [{entry.skill.label}] tung chiêu <u>{entry.skill.skillName}</u>
                        {entry.skill.damageDealt > 0 && ` gây ${entry.skill.damageDealt} sát thương`}
                        {entry.skill.healed > 0 && ` hồi ${entry.skill.healed} HP`}
                        {entry.skill.shieldGained > 0 && ` (+1 khiên)`}
                      </span>
                    )}
                    {entry.type === 'burn' && ` dính ${entry.damage} sát thương bỏng`}
                  </div>
                );
              })}
            </div>
          </div>
        ) : Array.isArray(result.breakdown) && result.breakdown.length > 0 ? (
          <div className="arena-result-log-card">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <h6 className="fw-bold mb-0" style={{ fontSize: '0.85rem' }}><Icon name="search" size={14} /> Diễn biến từng câu</h6>
              <span className="small"><span className="fw-bold text-success">{result.myPoints}</span> - <span className="fw-bold text-danger">{result.theirPoints}</span></span>
            </div>
            <div className="arena-result-log-list">
              {result.breakdown.map((row, i) => {
                const mineOk = row.opponentCorrect;
                const theirOk = row.challengerCorrect;
                const mineT = row.opponentTime;
                const theirT = row.challengerTime;
                let tag = '—';
                let tagCls = 'bg-secondary';
                if (row.winner === 'opponent') { tag = 'Bạn thắng'; tagCls = 'bg-success'; }
                else if (row.winner === 'challenger') { tag = 'Đối thủ thắng'; tagCls = 'bg-danger'; }
                else if (row.winner === 'tie') { tag = 'Hoà'; tagCls = 'bg-warning text-dark'; }
                return (
                  <div key={i} className="d-flex justify-content-between align-items-center py-1 border-bottom">
                    <span className="text-muted" style={{ minWidth: 26 }}>#{i + 1}</span>
                    <span style={{ minWidth: 62 }} className="text-start">
                      <Icon name={mineOk ? 'check' : 'x'} size={13} /> {mineT ? `${mineT}s` : '-'}
                    </span>
                    <span className={`badge ${tagCls}`} style={{ fontSize: '0.62rem' }}>{tag}</span>
                    <span style={{ minWidth: 62 }} className="text-end">
                      {theirT ? `${theirT}s` : '-'} <Icon name={theirOk ? 'check' : 'x'} size={13} />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <button className="btn btn-cowdi-primary w-100 py-2 fw-bold" onClick={backToLobby}>
          ← Quay về đấu trường
        </button>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  //  RENDER: LOBBY MODE
  // ═══════════════════════════════════════════════════════════
  const currentLp = arenaProfile?.lp ?? myStats.leaguePoints ?? 0;
  const currentTier = arenaProfile?.tier || getLeague(currentLp);
  const league = LEAGUES[currentTier] || LEAGUES.bronze;
  const nextLeagueKey = getNextLeague(currentTier);
  const nextLeague = nextLeagueKey ? LEAGUES[nextLeagueKey] : null;
  const progressToNext = nextLeague ? Math.min(100, Math.max(0, ((currentLp - league.min) / (nextLeague.min - league.min)) * 100)) : 100;

  // Split my duels
  const pendingDuels = myDuels.filter(d => d.status === 'pending' && d.challengerId === user.id);
  const completedDuels = myDuels.filter(d => d.status === 'completed');

  const weeklyChestsList = Object.values(ARENA_CONFIG.WEEKLY_CHESTS);

  const socketDotColor = socketStatus === 'connected' ? '#22c55e' : socketStatus === 'reconnecting' ? '#f59e0b' : '#ef4444';
  const socketStatusLabel = socketStatus === 'connected' ? 'Realtime: Đã kết nối' : socketStatus === 'reconnecting' ? 'Realtime: Đang kết nối lại…' : 'Realtime: Ngoại tuyến';

  return (
    <div className="fade-in arena-page-container" style={{ position: 'relative' }}>
      {/* Chấm trạng thái kết nối realtime ở góc */}
      <div
        title={socketStatusLabel}
        style={{
          position: 'absolute',
          top: 8,
          right: 10,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          fontSize: '0.72rem',
          color: '#64748b',
          zIndex: 5,
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: socketDotColor,
            display: 'inline-block',
          }}
        />
        <span className="d-none d-sm-inline">
          {socketStatus === 'connected' ? 'Trực tuyến' : socketStatus === 'reconnecting' ? 'Đang nối…' : 'Ngoại tuyến'}
        </span>
      </div>
      {/* Header */}
      <div className="text-center mb-3">
        <h2 className="fw-bold"><span className="me-2"><Icon name="swords" size={32} /></span>Đấu trường Pet</h2>
        <p className="text-muted small">Học bài để nhận vé đấu · Đấu xếp hạng nhận Sữa & Rương tuần!</p>
      </div>
      {realtimeDegraded && (
        <div className="alert alert-warning py-2 px-3 small mb-3">
          ⚠️ Mất kết nối thời gian thực, đang thử lại… (tự đồng bộ dự phòng qua HTTP)
        </div>
      )}

      {/* My Stats & Tickets Card (v2) */}
      <div className="card shadow-sm mb-3" style={{ background: league.bg, borderRadius: 16 }}>
        <div className="card-body">
          <div className="d-flex align-items-center gap-3">
            <div className="text-center">
              <div className="fs-1 emoji-big"><Emoji e={league.icon} size={44} /></div>
              <div className="fw-bold small" style={{ color: league.color }}>{league.name}</div>
            </div>
            <div className="flex-grow-1">
              <div className="d-flex justify-content-between align-items-center small mb-1">
                <span className="fw-bold fs-6">{currentLp} LP</span>
                <span className="badge bg-white text-dark border shadow-sm px-2 py-1">
                  🎫 <strong>{arenaProfile?.tickets ?? 3}</strong>/15 vé
                </span>
              </div>
              <div className="progress" style={{ height: 8 }}>
                <div className="progress-bar" style={{ width: `${progressToNext}%`, backgroundColor: league.color }}></div>
              </div>
              <div className="d-flex justify-content-between align-items-center mt-2 small">
                <div className="d-flex gap-3">
                  <span className="text-success fw-bold">{myStats.duelWins}W</span>
                  <span className="text-danger fw-bold">{myStats.duelLosses}L</span>
                  {nextLeague && (
                    <span className="text-muted">Mốc {nextLeague.name}: {nextLeague.min} LP</span>
                  )}
                </div>
              </div>
            </div>
            <div>{myPetImage ? <img src={myPetImage} alt={myPetInfo.name} style={{ width: 52, height: 52, objectFit: 'contain' }} /> : <span className="fs-2 emoji-big"><Emoji e={myPetEmoji} size={36} /></span>}</div>
          </div>
        </div>
      </div>

      {/* Weekly Chests Progress (D4) */}
      <div className="card shadow-sm mb-3" style={{ borderRadius: 14 }}>
        <div className="card-body py-2 px-3">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="fw-bold small">🏆 Rương Tuần ({arenaProfile?.winsThisWeek || 0} trận thắng)</span>
            <span className="text-muted" style={{ fontSize: '0.72rem' }}>Reset thứ Hai</span>
          </div>
          <div className="row g-2">
            {weeklyChestsList.map((ch) => {
              const claimed = (arenaProfile?.claimedWeeklyChests || []).includes(ch.id);
              const unlocked = (arenaProfile?.winsThisWeek || 0) >= ch.winsRequired;
              return (
                <div key={ch.id} className="col-4">
                  <div className={`border rounded p-2 text-center ${claimed ? 'bg-light text-muted' : unlocked ? 'border-success bg-success-subtle' : 'bg-white'}`}>
                    <div className="fw-bold" style={{ fontSize: '0.78rem' }}>{ch.labelVi}</div>
                    <div className="text-muted" style={{ fontSize: '0.68rem' }}>
                      {ch.winsRequired} thắng · +{ch.rewardMilk}🥛
                      {ch.rewardGem > 0 ? ` +${ch.rewardGem}💎` : ''}
                      {ch.rewardStoneShards > 0 ? ` +${ch.rewardStoneShards}🪨` : ''}
                    </div>
                    {claimed ? (
                      <span className="badge bg-secondary mt-1" style={{ fontSize: '0.65rem' }}>Đã nhận</span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        className="btn btn-xs btn-success py-0 px-2 mt-1 fw-bold"
                        style={{ fontSize: '0.7rem' }}
                        onClick={() => handleClaimChest(ch.id)}
                      >
                        Nhận quà!
                      </button>
                    ) : (
                      <span className="text-muted d-block mt-1" style={{ fontSize: '0.65rem' }}>
                        {arenaProfile?.winsThisWeek || 0}/{ch.winsRequired}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lời mời thách đấu bạn bè đến (hiển thị ngay giữa trang /duel) */}
      {incomingFriendRooms.length > 0 && (
        <div className="cowdi-card p-3 mb-3 border border-success bg-light">
          {incomingFriendRooms.map((inv) => (
            <div key={inv.roomId} className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <div className="fw-bold text-success">
                  ⚔️ {inv.challenger?.displayName || 'Bạn bè'} mời bạn đấu trực tiếp!
                </div>
                <div className="small text-muted">
                  {inv.hasTicket ? 'Trận Xếp hạng 1 vé (100% thưởng Sữa & LP)' : 'Trận Giao hữu 0 vé (không tính LP, không thưởng)'}
                </div>
              </div>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-cowdi-primary fw-bold"
                  onClick={() => respondIncomingFriendRoom(inv.roomId, true)}
                >
                  ✅ Đồng ý vào phòng
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => respondIncomingFriendRoom(inv.roomId, false)}
                >
                  Từ chối
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Primary Arena v2 Actions: Ẩn hoàn toàn Ghép cặp khi !ARENA_SHOW_MATCHMAKING_UI */}
      {ARENA_SHOW_MATCHMAKING_UI && (
        pendingFriendRoom ? (
          <div className="cowdi-card p-3 mb-3 text-center border border-primary bg-light">
            <div className="fw-bold mb-1">
              ⏳ Đang chờ {pendingFriendRoom.friendName} đồng ý vào phòng...
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={cancelFriendRoomWait}
            >
              Huỷ lời mời
            </button>
          </div>
        ) : matchmaking && matchWaitLeft > 0 ? (
          <div className="cowdi-card p-3 mb-3 text-center border border-warning bg-light">
            <div className="fw-bold mb-1">
              ⏳ Đang tìm người chơi ghép cặp... ({matchWaitLeft}s)
            </div>
            <div className="d-flex gap-2 justify-content-center mt-2">
              <button
                type="button"
                className="btn btn-sm btn-warning fw-bold"
                onClick={() => { matchForceBotRef.current = true; }}
              >
                ⚡ Đấu ngay với Máy (50%)
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={cancelMatchmaking}
              >
                Huỷ tìm trận
              </button>
            </div>
          </div>
        ) : (
          <div className="row g-2 mb-3">
            <div className="col-12 col-md-6">
              <button
                type="button"
                className="btn btn-cowdi-primary w-100 py-3 fw-bold"
                disabled={matchmaking}
                onClick={() => startArenaMatch(true)}
              >
                {matchmaking ? '⏳ Đang ghép trận...' : '⚔️ Ghép cặp (1 vé)'}
              </button>
            </div>
            <div className="col-12 col-md-6">
              <button
                type="button"
                className="btn btn-outline-primary w-100 py-3 fw-bold"
                disabled={matchmaking}
                onClick={openFriendPicker}
              >
                👥 Mời bạn đấu trực tiếp
              </button>
            </div>
          </div>
        )
      )}

      {/* KHU VỰC 1: BẢNG ĐẤU BẢN SAO SỐ (3 ĐỐI THỦ OMG3Q) */}
      <div className="cowdi-card p-3 mb-3 arena-challenge-board-card">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-0">⚔️ Đấu Bản sao số</h5>
            <div className="small text-muted">
              1 vé · {challengeBoard?.rewardMode === 'ranked' ? '100% thưởng Sữa & LP' : '+2 🥛/câu đúng · thắng +4 🥛 · tính LP & Rương tuần'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary fw-semibold"
            disabled={boardRefreshing || boardLoading || (challengeBoard && challengeBoard.refreshesRemaining <= 0)}
            onClick={handleRefreshChallengeBoard}
            title={
              challengeBoard?.refreshesRemaining <= 0
                ? `Tự hồi +1 lượt sau ${formatMmSs(boardRefillSec)} (tối đa ${challengeBoard?.dailyRefreshLimit ?? 5} lượt)`
                : boardRefillSec > 0
                  ? `Đổi 3 đối thủ mới · Hồi +1 lượt sau ${formatMmSs(boardRefillSec)}`
                  : `Đổi 3 đối thủ mới (tự hồi +1 lượt mỗi ${challengeBoard?.regenMinutes ?? 30} phút)`
            }
          >
            {boardRefreshing
              ? '⏳ Đang làm mới...'
              : challengeBoard && challengeBoard.refreshesRemaining <= 0
                ? `🔄 Hồi lượt sau ${formatMmSs(boardRefillSec)}`
                : `🔄 Làm mới (${challengeBoard?.refreshesRemaining ?? 5}/${challengeBoard?.dailyRefreshLimit ?? 5}${boardRefillSec > 0 ? ` · +1 sau ${formatMmSs(boardRefillSec)}` : ''})`}
          </button>
        </div>

        {boardLoading && !challengeBoard ? (
          <div className="text-center py-4 text-muted small">
            <div className="spinner-border spinner-border-sm text-primary me-2" role="status"></div>
            Đang tải 3 đối thủ phù hợp...
          </div>
        ) : (
          <div className="arena-omg3q-grid">
            {(challengeBoard?.slots || []).map((slot) => {
              const snap = slot.petSnapshot || {};
              const sp = PET_REGISTRY[snap.speciesId] || PET_REGISTRY.cowdi;
              const img = resolvePetImage(snap.speciesId, snap.evolution || 0);
              const tierObj = LEAGUES[slot.tier] || LEAGUES.bronze;
              const elemObj = ELEMENT_COLORS[snap.element] || ELEMENT_COLORS.neutral;
              const limitReached = !slot.isAiFiller && (slot.dailyMatchesPlayed >= (slot.dailyMatchesLimit || 2));
              return (
                <div key={`slot_${slot.slotIndex}_${slot.opponentId || 'ai'}`} className="arena-omg3q-card">
                  <div className="arena-omg3q-top-badges d-flex justify-content-between align-items-center gap-1 mb-1">
                    <span className="badge rounded-pill arena-omg3q-tier-badge" style={{ background: tierObj.bg, color: tierObj.color }}>
                      {tierObj.icon} <span className="d-none d-md-inline">{tierObj.name} · </span>{slot.lp} LP
                    </span>
                    {slot.isFriend ? (
                      <span className="badge bg-primary-subtle text-primary arena-omg3q-twin-badge">
                        <span className="d-none d-md-inline">👥 Bạn bè · </span>🤖 Bản sao số
                      </span>
                    ) : (
                      <span className="badge bg-info-subtle text-info-emphasis arena-omg3q-twin-badge">🤖 Bản sao số</span>
                    )}
                  </div>

                  <div className="arena-omg3q-avatar-wrap">
                    {slot.cosmetics?.effect && (
                      <PetAura effectId={slot.cosmetics.effect} size={86} />
                    )}
                    <PetAvatar
                      petId={snap.speciesId || 'cowdi'}
                      stage={(snap.evolution || 0) + 1}
                      group={snap.group || sp?.group || 'herb'}
                      bond={bondOf(snap.skills)}
                      topSkill={topSkillOf(snap.skills)}
                      mode="idle"
                      canvasBubble={false}
                      fallbackSrc={img || undefined}
                      alt={slot.displayName}
                      style={{ width: 82, maxWidth: 82, maxHeight: 82 }}
                    />
                  </div>

                  <div className="arena-omg3q-name fw-bold text-truncate text-center mt-1" title={slot.displayName}>
                    {slot.displayName}
                  </div>
                  <div className="arena-omg3q-tags d-flex justify-content-center align-items-center gap-1 flex-wrap mt-1">
                    <span className="badge bg-dark arena-omg3q-meta-badge">
                      {sp?.name || 'Pet'} · C{(snap.evolution || 0) + 1}
                    </span>
                    <span
                      className="badge arena-omg3q-meta-badge"
                      style={{ backgroundColor: elemObj?.bg || '#eee', color: elemObj?.color || '#333' }}
                    >
                      {elemObj?.name || snap.element}
                    </span>
                  </div>

                  <div className="arena-omg3q-stats d-flex justify-content-center gap-2 small text-muted mt-1 mb-2">
                    <span>⚔️ LC <strong>{slot.powerScore || 0}</strong></span>
                    {slot.stats && <span className="d-none d-md-inline">❤️ {slot.stats.hp} · 💥 {slot.stats.atk}</span>}
                  </div>

                  <button
                    type="button"
                    className="btn btn-cowdi-primary btn-sm w-100 fw-bold mt-auto arena-omg3q-fight-btn"
                    disabled={matchmaking || limitReached}
                    onClick={() => handleStartChallengeBoardMatch(slot)}
                  >
                    {limitReached
                      ? 'Đủ 2/2'
                      : matchmaking
                        ? '⏳...'
                        : (<><span className="d-none d-md-inline">⚔️ Chiến đấu</span><span className="d-md-none">⚔️ Đấu</span></>)}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* KHU VỰC 2: ĐÁNH BOSS NGUYÊN TỐ (THAY NÚT LUYỆN TẬP AI) */}
      {bossStatus?.boss && (() => {
        const b = bossStatus.boss;
        const daily = bossStatus.daily || {};
        const bossImg = resolvePetImage(b.speciesId, 4);
        const bossElem = ELEMENT_COLORS[b.element] || ELEMENT_COLORS.fire;
        const counterElem = ELEMENT_COLORS[b.counterElement] || ELEMENT_COLORS.water;
        const milkPct = Math.min(100, Math.round(((daily.claimedMilk || 0) / (daily.maxDailyMilk || 40)) * 100));
        return (
          <div className="cowdi-card p-3 mb-4 arena-boss-banner">
            <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap mb-3">
              <div className="d-flex align-items-center gap-3">
                <div className="arena-boss-portrait">
                  <PetAura effectId="aura_golden_flame" size={76} />
                  <img
                    src={bossImg || '/assets/images/pets/Cowdi/Cowdi_junior.webp'}
                    alt={b.nameVi}
                    style={{ width: 66, height: 66, objectFit: 'contain', position: 'relative', zIndex: 2 }}
                  />
                </div>
                <div>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <h5 className="fw-bold mb-0">👹 Đánh Boss: {b.nameVi}</h5>
                    <span className="badge" style={{ backgroundColor: bossElem?.bg || '#fee2e2', color: bossElem?.color || '#b91c1c' }}>
                      Hệ {b.elementLabelVi}
                    </span>
                    <span className="badge bg-success-subtle text-success border border-success-subtle">
                      0 vé · 0 LP
                    </span>
                  </div>
                  <div className="small text-muted mt-1">
                    Gợi ý mang pet hệ{' '}
                    <strong style={{ color: counterElem?.color || '#0284c7' }}>
                      {b.counterElementLabelVi} (×1.2 sát thương)
                    </strong>
                    {' · '}Bào máu đạt mốc <strong>30% / 60% / 100%</strong> để nhận thưởng bù!
                  </div>
                </div>
              </div>

              <div className="text-end" style={{ minWidth: 185 }}>
                <div className="small fw-semibold">
                  Quà hôm nay: <span className="text-primary">{daily.claimedMilk || 0}/{daily.maxDailyMilk || 40} 🥛</span>
                  {' · '}
                  <span className="text-info-emphasis">{daily.claimedShards || 0}/{daily.maxDailyShards || 2} 🧩</span>
                </div>
                <div className="progress mt-1" style={{ height: 6 }}>
                  <div className="progress-bar bg-warning" style={{ width: `${milkPct}%` }} />
                </div>
                {daily.isDailyCapReached && (
                  <div className="small text-success fw-semibold mt-1">
                    ✓ Đã nhận đủ quà ngày (vẫn luyện tập thoải mái)
                  </div>
                )}
              </div>
            </div>

            <div className="arena-boss-tier-grid">
              {(bossStatus.tiers || []).map((t) => {
                const m30 = t.milestones?.[0];
                const m60 = t.milestones?.[1];
                const m100 = t.milestones?.[2];
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`arena-boss-tier-btn w-100 h-100 d-flex flex-column justify-content-between text-start p-2 px-3 rounded-3 border ${t.id === 'legendary' ? 'border-danger-subtle' : t.id === 'elite' ? 'border-warning-subtle' : 'border-success-subtle'}`}
                    disabled={matchmaking}
                    onClick={() => handleStartBossMatch(t.id)}
                  >
                    <div className="d-flex justify-content-between align-items-center w-100 gap-2">
                      <span className="fw-bold">{t.badgeIcon} {t.labelVi}</span>
                      <span className="badge bg-dark">{t.maxHp} HP</span>
                    </div>
                    <div className="small text-muted mt-2" style={{ fontSize: '0.73rem', lineHeight: 1.4 }}>
                      30%: {m30?.milk}🥛 · 60%: {m60?.milk}🥛{m60?.shards ? `+${m60.shards}🧩` : ''} · 100%: {m100?.milk}🥛{m100?.shards ? `+${m100.shards}🧩` : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Modal chọn bạn bè đấu trực tiếp */}
      {showFriendPicker && (
        <div className="cowdi-card p-3 mb-4 border border-primary">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="fw-bold mb-0">
              {canUsePvp ? '👥 Chọn bạn bè để mời đấu (100% thưởng)' : '🤖 Chọn bạn bè để đấu Bản sao số'}
            </h6>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setShowFriendPicker(false)}
            >
              Đóng
            </button>
          </div>
          {friendsLoading ? (
            <div className="text-center py-2 text-muted small">Đang tải danh sách bạn bè...</div>
          ) : friendsList.length === 0 ? (
            <div className="text-center py-2 text-muted small">
              Bạn chưa có bạn bè nào. Hãy vào mục Bạn bè để kết bạn trước nhé!
            </div>
          ) : (
            <div className="d-grid gap-2" style={{ maxHeight: 240, overflowY: 'auto' }}>
              {friendsList.map((fr) => {
                const fid = Number(fr.userId || fr.id);
                const isOnline = onlineFriendIds.has(fid);
                return (
                <div key={fid} className="d-flex justify-content-between align-items-center p-2 border rounded bg-white">
                  <div>
                    <div className="fw-bold d-flex align-items-center gap-2">
                      <span
                        title={isOnline ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: '50%',
                          backgroundColor: isOnline ? '#22c55e' : '#cbd5e1',
                          display: 'inline-block',
                          flexShrink: 0,
                        }}
                      />
                      <span>{fr.displayName || fr.nickname || 'Bạn bè'}</span>
                      {isOnline && <span className="badge bg-success-subtle text-success" style={{ fontSize: '0.68rem' }}>Online</span>}
                    </div>
                    <div className="small text-muted">Mã: {fr.friendCode || '—'}</div>
                  </div>
                  <div className="d-flex gap-1 flex-wrap justify-content-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary fw-semibold"
                      disabled={friendTwinLoading}
                      onClick={() => openFriendTwinConfirm(fid)}
                    >
                      🤖 Bản sao số (1 vé · 50%)
                    </button>
                    {canUsePvp && (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm btn-cowdi-primary fw-bold"
                          onClick={() => startArenaMatch(true, fr.userId || fr.id, fr.displayName || fr.nickname || 'Bạn bè')}
                        >
                          Đấu 1 vé (100%)
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => startArenaMatch(false, fr.userId || fr.id, fr.displayName || fr.nickname || 'Bạn bè')}
                        >
                          Giao hữu (0 vé)
                        </button>
                      </>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Hộp xác nhận Đấu Bản sao số bạn bè (FR-VIS-04, kèm cảnh báo chênh cấp/LP) */}
      {friendTwinPreview && (() => {
        const oppSnap = friendTwinPreview.petSnapshot || {};
        const oppSpecies = PET_REGISTRY[oppSnap.speciesId] || PET_REGISTRY.cowdi;
        const oppImg = resolvePetImage(oppSnap.speciesId, oppSnap.evolution || 0);
        const oppTier = LEAGUES[friendTwinPreview.tier] || LEAGUES.bronze;
        return (
          <div className="cowdi-card p-3 mb-4 border border-primary bg-light shadow-sm">
            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div className="fw-bold text-primary">
                🤖 Xác nhận đấu {friendTwinPreview.displayName}
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary py-0"
                onClick={() => setFriendTwinPreview(null)}
              >
                Đóng
              </button>
            </div>

            <div className="d-flex align-items-center gap-3 p-2 bg-white rounded border mb-2">
              {oppImg ? (
                <img src={oppImg} alt={oppSpecies?.name || 'Pet'} width="56" height="56" style={{ objectFit: 'contain' }} />
              ) : (
                <span className="fs-2"><Emoji e={oppSpecies?.emoji || '🐮'} size={40} /></span>
              )}
              <div className="flex-grow-1 small">
                <div className="fw-bold">
                  {oppSpecies?.name || 'Pet'} · <span className="badge bg-dark">C{(oppSnap.evolution || 0) + 1}</span>
                </div>
                <div className="text-muted">
                  {oppTier.icon} {oppTier.name} ({friendTwinPreview.lp} LP) · Đã đấu hôm nay: <strong>{friendTwinPreview.dailyRewardedCount}/{friendTwinPreview.dailyLimit}</strong>
                </div>
                <div className="text-muted">
                  Tốn <strong>1 vé</strong> · Nhận <strong>50%</strong> Sữa (4/2/1 + 2/câu đúng) &amp; <strong>50% LP</strong> (như Ghost Bot).
                </div>
              </div>
            </div>

            {friendTwinPreview.hasGapWarning && (
              <div className="alert alert-warning py-2 px-3 small mb-2">
                ⚠️ <strong>Cảnh báo chênh lệch sức mạnh:</strong>{' '}
                {friendTwinPreview.evoDiff > 1 && `Chênh ${friendTwinPreview.evoDiff} cấp tiến hoá. `}
                {friendTwinPreview.lpDiff > 150 && `Chênh ${friendTwinPreview.lpDiff} LP. `}
                Bản sao số vẫn giữ nguyên chỉ số pet thật của bạn bè!
              </div>
            )}

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setFriendTwinPreview(null)}
              >
                Huỷ
              </button>
              <button
                type="button"
                className="btn btn-sm btn-cowdi-primary fw-bold"
                disabled={matchmaking}
                onClick={confirmStartFriendTwin}
              >
                ⚔️ Vào trận (1 vé)
              </button>
            </div>
          </div>
        );
      })()}

      {/* Lời thách đấu kiểu cũ (/api/duel) đã bỏ: giao hữu với bạn dùng phòng 2 người realtime (Mời bạn → Giao hữu 0 vé). */}

      {/* My pending duels */}
      {pendingDuels.length > 0 && (
        <>
          <h6 className="fw-bold mb-2"><Icon name="hourglass" size={18} /> Đang chờ đối thủ</h6>
          <div className="d-grid gap-2 mb-4">
            {pendingDuels.map(duel => (
              <div key={duel.id} className="card shadow-sm">
                <div className="card-body d-flex align-items-center gap-2 py-2">
                  {myPetImage ? <img src={myPetImage} alt={myPetInfo.name} style={{ width: 36, height: 36, objectFit: 'contain' }} /> : <span className="fs-3"><Emoji e={myPetEmoji} size={28} /></span>}
                  <div className="flex-grow-1">
                    <div className="fw-bold small">Thách đấu #{duel.id}</div>
                    <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                      Điểm: {duel.challengerScore}/{duel.questionCount} · {timeAgo(duel.createdAt)}
                    </div>
                  </div>
                  <span className="badge bg-warning text-dark">Chờ...</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Completed duels */}
      {completedDuels.length > 0 && (
        <>
          <h6 className="fw-bold mb-2"><Icon name="scroll" size={18} /> Lịch sử đấu</h6>
          <div className="d-grid gap-2 mb-4">
            {completedDuels.slice(0, 10).map(duel => {
              const isChallenger = duel.challengerId === user.id;
              const myScore = isChallenger ? duel.challengerScore : duel.opponentScore;
              const theirScore = isChallenger ? duel.opponentScore : duel.challengerScore;
              const isWin = duel.winnerId === user.id;
              const isDraw = !duel.winnerId;
              const opponentNick = isChallenger ? (duel.opponentNick || 'Đối thủ') : duel.challengerNick;
              const opponentPetData = isChallenger ? duel.opponentPet : duel.challengerPet;

              return (
                <div key={duel.id} className={`card shadow-sm ${isWin ? 'border-success' : isDraw ? 'border-warning' : 'border-danger'}`}>
                  <div className="card-body d-flex align-items-center gap-2 py-2">
                    <span className={`fw-bold ${isWin ? 'text-success' : isDraw ? 'text-warning' : 'text-danger'}`}>
                      <Icon name={isWin ? 'check' : isDraw ? 'handshake' : 'x'} size={18} />
                    </span>
                    {resolvePetImage(opponentPetData?.speciesId, opponentPetData?.evolution) ? (
                      <img src={resolvePetImage(opponentPetData?.speciesId, opponentPetData?.evolution)} alt="" style={{ width: 32, height: 32, objectFit: 'contain' }} />
                    ) : (
                      <span className="fs-4"><Emoji e={petEmoji(opponentPetData)} size={24} /></span>
                    )}
                    <div className="flex-grow-1">
                      <div className="fw-bold small">vs {opponentNick}</div>
                      <div className="text-muted" style={{ fontSize: '0.7rem' }}>{timeAgo(duel.createdAt)}</div>
                    </div>
                    <div className="text-end">
                      <div className="fw-bold small">
                        <span className={isWin ? 'text-success' : ''}>{myScore}</span>
                        <span className="text-muted"> : </span>
                        <span className={!isWin && !isDraw ? 'text-success' : ''}>{theirScore}</span>
                      </div>
                      <span className={`badge ${isWin ? 'bg-success' : isDraw ? 'bg-warning text-dark' : 'bg-danger'}`} style={{ fontSize: '0.6rem' }}>
                        {isWin ? '+30 LP' : isDraw ? '+15 LP' : '+5 LP'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

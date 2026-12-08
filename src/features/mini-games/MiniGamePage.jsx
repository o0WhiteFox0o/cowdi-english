import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { speakQuiet } from '../../audio/speak';
import { useSEO } from '../../hooks/useSEO';
import { SEO_CONFIGS } from '../../data/seo-config';
import { LESSONS, getGroup, getGroupOfPath } from '../../data/lessons';
import { EXAM_LESSONS } from '../../data/lessons';
import { normalizeWordId } from '../vocab/wordProgress';
import { usePet } from '../../hooks/usePet';
import { useAuth } from '../../hooks/useAuth';
import { useUser, GAME_XP_DAILY_CAP } from '../../hooks/useUser';
import { useToast } from '../../components/layout/Toast';
import { useSound } from '../../hooks/useSound';
import { PET_REGISTRY, getEvolutionInfo } from '../../data/pets';
import { resolvePetStageFacing, shouldFlipPetHorizontal } from '../../../shared/pet-facing.js';
import Icon from '../../components/Icon';
import Emoji from '../../components/Emoji';
import FriendCopyName from '../../components/FriendCopyName';
import { simulateRace } from '../../../shared/minigame-race';

const COWDI_JUNIOR_IMG = '/assets/images/pets/Cowdi/Cowdi_junior.webp';

function resolvePetImg(speciesId, stage) {
  if (!speciesId) return null;
  const evo = getEvolutionInfo(speciesId, stage);
  return evo?.image || null;
}

function hpColor(hp) {
  if (hp > 60) return '#2ecc71';
  if (hp > 30) return '#f39c12';
  return '#e74c3c';
}

function tierBadgeClass(tier) {
  if (tier === 'easier') return 'bg-success-subtle text-success border border-success-subtle';
  if (tier === 'even') return 'bg-primary-subtle text-primary border border-primary-subtle';
  if (tier === 'stronger') return 'bg-warning-subtle text-dark border border-warning-subtle';
  return 'bg-danger-subtle text-danger border border-danger-subtle';
}

// ── Compact Battle Arena ─────────────────────────────────────────────────────
function MiniGameArena({
  playerHp,
  opponentHp,
  battleAnim,
  damagePopup,
  copyStumble,
  myPetImg,
  myPetEmoji,
  myPetName,
  myPetSpeciesId,
  myPetEvolution = 0,
  opponent,
}) {
  const isFriendCopy = opponent?.mode === 'friend_copy';
  const oppPetImg = isFriendCopy
    ? (resolvePetImg(opponent.speciesId, opponent.evolution || 0) || COWDI_JUNIOR_IMG)
    : COWDI_JUNIOR_IMG;

  const myNativeFacing = resolvePetStageFacing(
    PET_REGISTRY[myPetSpeciesId] || { id: myPetSpeciesId },
    (myPetEvolution || 0) + 1
  ).nativeFacing;
  const flipMyPet = shouldFlipPetHorizontal(myNativeFacing, 'right');

  const oppSpeciesId = isFriendCopy ? opponent.speciesId : 'cowdi';
  const oppStage = isFriendCopy ? (opponent.evolution || 0) + 1 : 3;
  const oppNativeFacing = resolvePetStageFacing(
    PET_REGISTRY[oppSpeciesId] || { id: oppSpeciesId },
    oppStage
  ).nativeFacing;
  const flipOppPet = shouldFlipPetHorizontal(oppNativeFacing, 'left');

  return (
    <div className="battle-arena minigame-battle-arena mb-3">
      <div className="battle-ground-line"></div>

      {/* Player HUD (Top-Left, above Player Pet) */}
      <div className="battle-hud battle-hud-mine">
        <div className="d-flex justify-content-between align-items-center mb-1 gap-2">
          <div className="d-flex align-items-center gap-1 text-truncate">
            {myPetImg ? (
              <img src={myPetImg} alt="" style={{ width: 18, height: 18, objectFit: 'contain' }} />
            ) : (
              <span style={{ fontSize: '0.9rem' }}>{myPetEmoji || '🐮'}</span>
            )}
            <span className="fw-bold text-truncate" style={{ fontSize: '0.78rem' }}>{myPetName || 'Bạn'}</span>
          </div>
          <span className="fw-bold" style={{ fontSize: '0.75rem', color: hpColor(playerHp) }}>
            {playerHp}/100
          </span>
        </div>
        <div className="hp-bar">
          <div className="hp-bar-fill" style={{ width: `${playerHp}%`, backgroundColor: hpColor(playerHp) }}></div>
        </div>
      </div>

      {/* Opponent HUD (Top-Right, above Opponent Pet) */}
      <div className="battle-hud battle-hud-opponent">
        <div className="d-flex justify-content-between align-items-center mb-1 gap-2">
          <span className="fw-bold" style={{ fontSize: '0.75rem', color: hpColor(opponentHp) }}>
            {opponentHp}/100
          </span>
          <div className="d-flex align-items-center gap-1 text-truncate">
            {isFriendCopy ? (
              <span className="fw-bold" style={{ fontSize: '0.78rem' }}>
                <FriendCopyName nickname={opponent.nickname} size={15} maxWidth={105} />
              </span>
            ) : (
              <span className="fw-bold text-truncate" style={{ fontSize: '0.78rem' }}>Cowdi Jr.</span>
            )}
            <img src={oppPetImg} alt="" style={{ width: 18, height: 18, objectFit: 'contain' }} />
          </div>
        </div>
        <div className="hp-bar">
          <div className="hp-bar-fill" style={{ width: `${opponentHp}%`, backgroundColor: hpColor(opponentHp) }}></div>
        </div>
      </div>

      {/* My Pet (Bottom-Left) */}
      <div className={`battle-pet battle-pet-mine ${
        battleAnim === 'attack-mine' ? 'anim-attack-mine' :
        battleAnim === 'damage-mine' ? 'anim-damage' :
        playerHp <= 0 ? 'anim-faint' : ''
      }`}>
        {myPetImg ? (
          <img
            src={myPetImg}
            alt="Pet của bạn"
            style={flipMyPet ? { transform: 'scaleX(-1)' } : undefined}
          />
        ) : (
          <div className="pet-emoji-lg emoji-big"><Emoji e={myPetEmoji || '🐮'} size={96} /></div>
        )}
      </div>

      {/* Opponent Pet (Bottom-Right) */}
      <div
        className={`battle-pet battle-pet-opponent ${
          battleAnim === 'attack-opponent' ? 'anim-attack-opponent' :
          battleAnim === 'damage-opponent' ? 'anim-damage' :
          opponentHp <= 0 ? 'anim-faint' : ''
        }`}
        style={isFriendCopy ? {
          opacity: 0.85,
          borderRadius: '18px',
          border: '2px dashed rgba(99, 102, 241, 0.45)',
          padding: 4,
          transform: copyStumble ? 'translateX(6px) rotate(4deg)' : undefined,
          transition: 'transform 0.15s ease',
        } : undefined}
      >
        <img
          src={oppPetImg}
          alt={isFriendCopy ? `${opponent.nickname}, bản sao` : 'Cowdi Junior'}
          style={flipOppPet ? { transform: 'scaleX(-1)' } : undefined}
        />
      </div>

      {/* Copy stumble cue ("Hụt!") */}
      {copyStumble && (
        <div
          className="badge bg-light text-secondary border shadow-sm"
          style={{
            position: 'absolute',
            right: '14%',
            top: '34%',
            fontSize: '0.78rem',
            fontWeight: 700,
            pointerEvents: 'none',
            zIndex: 6,
          }}
        >
          Hụt!
        </div>
      )}

      {/* Damage popup */}
      {damagePopup && (
        <div className={`damage-number ${damagePopup.target === 'opponent' ? 'damage-number-opponent' : 'damage-number-mine'}`}>
          {damagePopup.isCritical ? <><Icon name="boom" size={24} />{' '}</> : ''}-{damagePopup.amount}
        </div>
      )}
    </div>
  );
}

const ALL_VOCAB = [...LESSONS, ...EXAM_LESSONS].flatMap((l) => l.vocabulary || []);
const ALL_SENTENCES = [...LESSONS, ...EXAM_LESSONS].flatMap((l) =>
  (l.grammar || []).flatMap((g) =>
    g.examples.filter((ex) => ex.en.split(' ').length >= 3 && ex.en.split(' ').length <= 10)
      .map((ex) => ({ en: ex.en.replace(/[.!?]$/, ''), vi: ex.vi }))
  )
);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Shared TTS helper ───────────────────────────────────────────────────────
function speakText(text, rate = 0.9) {
  if (!text) return;
  speakQuiet(text, { lang: 'en', rate, scope: 'shared-minigame' });
}

function SpeakBtn({ text, rate = 0.9, size = 'sm', label = <Icon name="sound" size={16} /> }) {
  return (
    <button
      className={`btn btn-${size} btn-outline-info`}
      style={{ lineHeight: 1, padding: '3px 8px' }}
      onClick={(e) => { e.stopPropagation(); speakText(text, rate); }}
      title={`Nghe phát âm: ${text}`}
      type="button"
    >
      {label}
    </button>
  );
}

const GAMES = [
  {
    id: 'word-catch',
    icon: '🎯',
    title: 'Cowdi Bắt Từ',
    enTitle: 'Word Catch',
    desc: 'Bắt từ rơi',
    badge: 'Luyện từ',
    bg: '#DDD6FE',
    border: '#5B4BD8',
    banner: '#4338CA',
    art: '/image/minigames/minigame_cowdi_bat_tu.webp'
  },
  {
    id: 'sentence-puzzle',
    icon: '🧩',
    title: 'Ghép câu',
    enTitle: 'Sentence',
    desc: 'Ghép thành câu',
    badge: 'Luyện câu',
    bg: '#A7F3D0',
    border: '#059669',
    banner: '#047857',
    art: '/image/minigames/minigame_ghep_cau.webp'
  },
  {
    id: 'memory-match',
    icon: '🃏',
    title: 'Lật thẻ nhớ',
    enTitle: 'Memory Match',
    desc: 'Ghép cặp từ nhớ',
    badge: 'Ghi nhớ',
    bg: '#FED7AA',
    border: '#EA580C',
    banner: '#C2410C',
    art: '/image/minigames/minigame_lat_the_nho.webp'
  },
  {
    id: 'spelling-bee',
    icon: '🐝',
    title: 'Spelling Bee',
    enTitle: 'Spelling Bee',
    desc: 'Đánh vần từ',
    badge: 'Chính tả',
    bg: '#FEF08A',
    border: '#CA8A04',
    banner: '#92400E',
    art: '/image/minigames/minigame_spelling_bee.webp'
  },
  {
    id: 'speed-match',
    icon: '⚡',
    title: 'Tốc độ ánh sáng',
    enTitle: 'Speed Match',
    desc: 'Ghép từ 60s',
    badge: 'Phản xạ',
    bg: '#BAE6FD',
    border: '#0284C7',
    banner: '#0369A1',
    art: '/image/minigames/minigame_toc_do_anh_sang.webp'
  },
  {
    id: 'word-scramble',
    icon: '🔤',
    title: 'Xáo chữ',
    enTitle: 'Scramble',
    desc: 'Xếp lại chữ cái',
    badge: 'Xếp chữ',
    bg: '#E9D5FF',
    border: '#7C3AED',
    banner: '#6D28D9',
    art: '/image/minigames/minigame_xao_chu.webp'
  },
];

function MiniGameResultCard({
  matchResult,
  score,
  rounds,
  rewardMilk,
  rewardLoading,
  opponent,
  onRestart,
  onChangeOpponent,
  onContinueLearning,
}) {
  const isWin = matchResult === 'victory';
  const isDraw = matchResult === 'draw';
  const isFriendCopy = opponent?.mode === 'friend_copy';
  const needsMoreStudy = isFriendCopy && (opponent.tier === 'stronger' || opponent.tier === 'much_stronger');

  return (
    <div
      className={`card shadow-sm p-4 text-center my-3 border-2 ${isWin ? 'border-success' : isDraw ? 'border-primary' : 'border-warning'}`}
      style={{
        backgroundColor: isWin ? '#f4fbf5' : isDraw ? '#f4f8ff' : '#fffaf2',
        borderRadius: '16px',
        animation: 'cowdiSlideUp 0.25s ease-out',
        maxWidth: 500,
        margin: '0 auto',
      }}
    >
      <div style={{ fontSize: '4.2rem' }} className="emoji-big">
        {isWin ? '🏆' : isDraw ? '🤝' : '🌱'}
      </div>
      <h3 className={`fw-bold mt-2 ${isWin ? 'text-success' : isDraw ? 'text-primary' : 'text-dark'}`}>
        {isFriendCopy ? (
          isWin ? (
            <>Bạn đã vượt qua <FriendCopyName nickname={opponent.nickname} size={20} />!</>
          ) : (
            <>Chưa vượt qua <FriendCopyName nickname={opponent.nickname} size={20} /></>
          )
        ) : (
          isWin ? 'Hoàn thành xuất sắc!' : isDraw ? 'Ngang tài ngang sức!' : 'Chưa vượt qua'
        )}
      </h3>
      <p className="text-muted mb-3" style={{ fontSize: '0.95rem' }}>
        {isFriendCopy ? (
          isWin
            ? `Tuyệt vời! Bạn đã hoàn thành ván luyện tập sau ${rounds} lượt.`
            : needsMoreStudy && opponent.hint
              ? opponent.hint
              : 'Thử lại nhé!'
        ) : (
          isWin
            ? `Xuất sắc! Bạn đã vượt qua Cowdi Jr. sau ${rounds} lượt!`
            : `Cowdi Jr. đã dẫn trước sau ${rounds} lượt. Thử lại nhé!`
        )}
      </p>

      <div className="d-flex justify-content-center gap-3 mb-4 flex-wrap">
        <div className="p-2 px-3 rounded bg-white border shadow-sm" style={{ minWidth: 120 }}>
          <span className="text-muted small d-block">Số câu đúng</span>
          <strong className="fs-5 text-dark">{score} câu</strong>
        </div>
        <div className="p-2 px-3 rounded bg-white border shadow-sm" style={{ minWidth: 130 }}>
          <span className="text-muted small d-block">Sữa nhận được</span>
          <strong className="fs-5 text-primary">
            {rewardLoading
              ? 'Đang tính...'
              : (rewardMilk != null ? `+${rewardMilk} 🥛` : '0 🥛')}
          </strong>
        </div>
      </div>

      <div className="d-flex justify-content-center gap-2 flex-wrap">
        <button type="button" className="btn btn-cowdi-primary px-4 py-2 fw-bold" onClick={onRestart}>
          <Icon name="rocket" size={18} /> Thử lại
        </button>
        <button type="button" className="btn btn-outline-secondary px-3 py-2" onClick={onChangeOpponent}>
          Chọn đối thủ khác
        </button>
        <button type="button" className="btn btn-outline-success px-3 py-2" onClick={onContinueLearning}>
          Học bài tiếp
        </button>
      </div>
    </div>
  );
}

function OpponentPickerSheet({
  gameMeta,
  opponents,
  loading,
  selectedKey,
  onSelect,
  onStart,
  onClose,
  starting,
  isLoggedIn,
}) {
  if (!gameMeta) return null;
  const selectedOpp = selectedKey === 'cowdi_jr'
    ? null
    : opponents.find((o) => String(o.friendId) === String(selectedKey)) || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chọn đối thủ luyện tập"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(20, 24, 38, 0.45)',
        zIndex: 1050,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white shadow-lg w-100"
        style={{
          maxWidth: 540,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          maxHeight: '82vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '16px 18px 20px',
          animation: 'cowdiSlideUp 0.2s ease-out',
        }}
      >
        <div className="d-flex justify-content-between align-items-center mb-2">
          <div>
            <div className="text-muted small fw-semibold">{gameMeta.title}</div>
            <h5 className="fw-bold mb-0">Chọn đối thủ luyện tập</h5>
          </div>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>

        <div style={{ overflowY: 'auto', flex: '1 1 auto', paddingRight: 2 }} className="d-flex flex-column gap-2 my-2">
          {/* Dòng đầu: Cowdi Jr. */}
          <button
            type="button"
            className={`btn text-start p-2 px-3 rounded-3 border ${selectedKey === 'cowdi_jr' ? 'border-primary bg-primary-subtle' : 'bg-white'}`}
            onClick={() => onSelect('cowdi_jr')}
          >
            <div className="d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <img src={COWDI_JUNIOR_IMG} alt="Cowdi Jr." width="40" height="40" style={{ objectFit: 'contain' }} />
                <div>
                  <div className="fw-bold text-dark">Cowdi Jr.</div>
                  <div className="small text-muted">Luyện tập cơ bản theo nhịp của bạn</div>
                </div>
              </div>
              <span className="badge bg-light text-dark border">Mặc định</span>
            </div>
          </button>

          {/* Danh sách bản sao bạn bè */}
          {loading ? (
            <div className="text-center text-muted small py-3">Đang tải danh sách bạn bè...</div>
          ) : opponents.length > 0 ? (
            opponents.map((opp) => {
              const img = resolvePetImg(opp.speciesId, opp.evolution || 0) || COWDI_JUNIOR_IMG;
              const isSelected = String(selectedKey) === String(opp.friendId);
              return (
                <button
                  key={opp.friendId}
                  type="button"
                  className={`btn text-start p-2 px-3 rounded-3 border ${isSelected ? 'border-primary bg-primary-subtle' : 'bg-white'}`}
                  onClick={() => onSelect(String(opp.friendId))}
                >
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <img
                        src={img}
                        alt={opp.nickname}
                        width="40"
                        height="40"
                        className="rounded-circle bg-light p-1"
                        style={{ objectFit: 'contain', border: '1.5px dashed rgba(99,102,241,0.45)', opacity: 0.9 }}
                      />
                      <div className="min-w-0">
                        <div className="fw-bold text-dark">
                          <FriendCopyName nickname={opp.nickname} size={16} maxWidth={150} />
                        </div>
                        <div className="small text-muted text-truncate">{opp.hint}</div>
                      </div>
                    </div>
                    <span className={`badge flex-shrink-0 ${tierBadgeClass(opp.tier)}`}>
                      {opp.label}
                    </span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="text-center small text-muted py-2 px-2 border rounded-3 bg-light">
              {isLoggedIn ? (
                <>
                  Kết bạn để so tài với bản sao của bạn bè.{' '}
                  <Link to="/friends" className="fw-semibold" onClick={onClose}>
                    Mở mục Bạn bè →
                  </Link>
                </>
              ) : (
                'Đăng nhập và kết bạn để so tài với bản sao của bạn bè.'
              )}
            </div>
          )}
        </div>

        {selectedOpp && (
          <div className="small text-muted bg-light rounded-3 px-3 py-2 mb-2">
            <strong>Gợi ý:</strong> {selectedOpp.hint}
          </div>
        )}

        <button
          type="button"
          className="btn btn-cowdi-primary w-100 py-2 fw-bold"
          disabled={starting}
          onClick={onStart}
        >
          {starting ? '⏳ Đang chuẩn bị...' : '🚀 Bắt đầu luyện tập'}
        </button>
      </div>
    </div>
  );
}

export default function MiniGamePage() {
  useSEO(SEO_CONFIGS['/mini-games']);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const preselectedFriendParam = searchParams.get('friend');

  const [game, setGame] = useState(null);
  const [gameKey, setGameKey] = useState(0);
  const [pickerGameId, setPickerGameId] = useState(null);
  const [opponents, setOpponents] = useState([]);
  const [opponentsLoading, setOpponentsLoading] = useState(false);
  const [selectedOpponentKey, setSelectedOpponentKey] = useState(() => (
    preselectedFriendParam ? String(preselectedFriendParam) : 'cowdi_jr'
  ));
  const [startingMatch, setStartingMatch] = useState(false);
  const [activeOpponent, setActiveOpponent] = useState({ mode: 'practice' });

  const { user, authFetch } = useAuth();
  const { petData, onQuizComplete } = usePet();
  const { userData, syncWallet, recordQuestionResult } = useUser();
  const [practiceRemaining, setPracticeRemaining] = useState(GAME_XP_DAILY_CAP);

  const gameRunSetRef = useRef(new Set());
  const matchIdRef = useRef(null);
  const matchSeedRef = useRef('local');
  const matchStartMsRef = useRef(0);
  const playerEventsRef = useRef([]);
  const pendingEventsRef = useRef([]);
  const copyScheduleRef = useRef([]);
  const triggeredCopyEventsRef = useRef([]);
  const copyIdxRef = useRef(0);
  const copyTimerRef = useRef(null);
  const flushTimerRef = useRef(null);
  const matchEndedRef = useRef(false);
  const matchScoreRef = useRef(0);
  const matchRoundsRef = useRef(0);
  const playerHpRef = useRef(100);
  const opponentHpRef = useRef(100);
  const matchEndTimerRef = useRef(null);
  const battleAnimRef = useRef(null);
  const stumbleTimerRef = useRef(null);

  const gameRules = useMemo(() => (
    getGroupOfPath(userData.activePath)?.rules
    || getGroup(userData.learnerGroup)?.rules
    || getGroup('intermediate')?.rules
  ), [userData.activePath, userData.learnerGroup]);
  const showToast = useToast();
  const { play } = useSound();

  // Battle state
  const [playerHp, setPlayerHp] = useState(100);
  const [opponentHp, setOpponentHp] = useState(100);
  const [battleAnim, setBattleAnim] = useState(null);
  const [damagePopup, setDamagePopup] = useState(null);
  const [copyStumble, setCopyStumble] = useState(false);
  const [matchResult, setMatchResult] = useState(null); // 'victory' | 'defeat' | 'draw' | null
  const [matchScore, setMatchScore] = useState(0);      // số câu đúng
  const [matchRounds, setMatchRounds] = useState(0);    // tổng số câu
  const [serverRewardMilk, setServerRewardMilk] = useState(null);
  const [rewardLoading, setRewardLoading] = useState(false);

  const myPetInfo = useMemo(() => {
    const pet = petData?.collection?.[petData?.activePetId];
    if (!pet) return { emoji: '🐮', speciesId: null, evolution: 0, name: 'Bạn' };
    const species = PET_REGISTRY[pet.speciesId];
    const evo = getEvolutionInfo(pet.speciesId, pet.evolution);
    return {
      emoji: evo?.emoji || species?.emoji || '🐮',
      speciesId: pet.speciesId,
      evolution: pet.evolution || 0,
      name: pet.customName || evo?.name || species?.name || 'Bạn',
    };
  }, [petData]);

  const myPetImg = useMemo(() => resolvePetImg(myPetInfo.speciesId, myPetInfo.evolution), [myPetInfo]);

  const clearAllTimers = useCallback(() => {
    clearTimeout(matchEndTimerRef.current);
    clearTimeout(battleAnimRef.current);
    clearTimeout(stumbleTimerRef.current);
    clearInterval(copyTimerRef.current);
    clearInterval(flushTimerRef.current);
    copyTimerRef.current = null;
    flushTimerRef.current = null;
  }, []);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  // Tải hạn mức Sữa Luyện tập từ /api/minigame/status
  useEffect(() => {
    if (!user) return;
    authFetch('/api/minigame/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.remainingToday === 'number') {
          setPracticeRemaining(d.remainingToday);
        }
      })
      .catch(() => {});
  }, [user, authFetch]);

  // Tải danh sách đối thủ bạn bè khi mở tấm chọn đối thủ
  const loadOpponents = useCallback(async (gId) => {
    if (!user) {
      setOpponents([]);
      return;
    }
    setOpponentsLoading(true);
    try {
      const res = await authFetch(`/api/minigame/opponents?gameId=${encodeURIComponent(gId)}`);
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data?.opponents) ? data.opponents : [];
        setOpponents(list);
        if (preselectedFriendParam && list.some((o) => String(o.friendId) === String(preselectedFriendParam))) {
          setSelectedOpponentKey(String(preselectedFriendParam));
        }
      }
    } catch {
      setOpponents([]);
    } finally {
      setOpponentsLoading(false);
    }
  }, [user, authFetch, preselectedFriendParam]);

  // Gửi lô sự kiện lên server định kỳ
  const flushEventsToServer = useCallback(async () => {
    const mId = matchIdRef.current;
    if (!user || !mId || pendingEventsRef.current.length === 0) return;
    const batch = pendingEventsRef.current.splice(0, pendingEventsRef.current.length);
    try {
      await authFetch(`/api/minigame/${mId}/event`, {
        method: 'POST',
        body: JSON.stringify({ events: batch }),
      });
    } catch {
      // Sẽ gửi bù trong /finish nếu cần
    }
  }, [user, authFetch]);

  const applyRaceUpdate = useCallback((latestSide, latestCorrect, endAtMs) => {
    const race = simulateRace({
      playerEvents: playerEventsRef.current,
      copyEvents: triggeredCopyEventsRef.current,
      seed: matchSeedRef.current,
    });
    const lastStep = race.timeline[race.timeline.length - 1];
    const dmg = lastStep?.dmg || 0;

    playerHpRef.current = race.playerHp;
    opponentHpRef.current = race.copyHp;
    setPlayerHp(race.playerHp);
    setOpponentHp(race.copyHp);

    if (latestSide === 'copy' && !latestCorrect) {
      clearTimeout(stumbleTimerRef.current);
      setCopyStumble(true);
      stumbleTimerRef.current = setTimeout(() => setCopyStumble(false), 650);
    } else if (dmg > 0) {
      clearTimeout(battleAnimRef.current);
      const target = (latestSide === 'player' && latestCorrect) ? 'opponent' : 'mine';
      setBattleAnim(target === 'opponent' ? 'attack-mine' : 'attack-opponent');
      setDamagePopup({ target, amount: dmg, isCritical: false });
      setTimeout(() => {
        setBattleAnim(target === 'opponent' ? 'damage-opponent' : 'damage-mine');
      }, 220);
      battleAnimRef.current = setTimeout(() => {
        setBattleAnim(null);
        setDamagePopup(null);
      }, 650);
    }

    if (race.copyHp <= 0 || race.playerHp <= 0) {
      clearInterval(copyTimerRef.current);
      copyTimerRef.current = null;
      const outcome = race.winner === 'player' ? 'victory' : (race.winner === 'copy' ? 'defeat' : 'draw');
      matchEndTimerRef.current = setTimeout(() => {
        triggerMatchEnd(outcome, matchScoreRef.current, matchRoundsRef.current, endAtMs);
      }, 700);
    }
  }, []);

  // Khởi tạo ván chơi mới (Cowdi Jr. hoặc Bản sao bạn bè)
  async function launchGameMatch(targetGameId, oppChoiceKey) {
    clearAllTimers();
    gameRunSetRef.current = new Set();
    matchEndedRef.current = false;
    matchScoreRef.current = 0;
    matchRoundsRef.current = 0;
    playerHpRef.current = 100;
    opponentHpRef.current = 100;
    playerEventsRef.current = [];
    pendingEventsRef.current = [];
    copyScheduleRef.current = [];
    triggeredCopyEventsRef.current = [];
    copyIdxRef.current = 0;
    matchIdRef.current = null;
    matchSeedRef.current = `local_${Date.now()}`;

    setPlayerHp(100);
    setOpponentHp(100);
    setBattleAnim(null);
    setDamagePopup(null);
    setCopyStumble(false);
    setMatchResult(null);
    setMatchScore(0);
    setMatchRounds(0);
    setServerRewardMilk(null);
    setRewardLoading(false);

    const isFriendCopy = Boolean(user && oppChoiceKey && oppChoiceKey !== 'cowdi_jr');
    let nextOpponent = { mode: 'practice' };

    if (user) {
      setStartingMatch(true);
      try {
        const res = await authFetch('/api/minigame/start', {
          method: 'POST',
          body: JSON.stringify({
            mode: isFriendCopy ? 'friend_copy' : 'practice',
            gameId: targetGameId,
            friendId: isFriendCopy ? Number(oppChoiceKey) : undefined,
            petInstanceId: petData?.activePetId || null,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          matchIdRef.current = data.matchId || null;
          matchSeedRef.current = data.seed || matchSeedRef.current;
          copyScheduleRef.current = Array.isArray(data.copyEvents) ? data.copyEvents : [];
          if (data.mode === 'friend_copy' && data.copy) {
            nextOpponent = { mode: 'friend_copy', ...data.copy };
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          if (isFriendCopy) {
            showToast(errData.messageVi || 'Không thể bắt đầu với bản sao bạn bè, hãy thử lại sau giây lát.', 'warning');
            setStartingMatch(false);
            return;
          }
        }
      } catch {
        if (isFriendCopy) {
          showToast('Kết nối tạm gián đoạn, vui lòng thử lại.', 'warning');
          setStartingMatch(false);
          return;
        }
      } finally {
        setStartingMatch(false);
      }
    }

    setActiveOpponent(nextOpponent);
    setPickerGameId(null);
    setGame(targetGameId);
    setGameKey((k) => k + 1);
    matchStartMsRef.current = Date.now();

    if (preselectedFriendParam) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('friend');
      setSearchParams(nextParams, { replace: true });
    }

    // Gom lô sự kiện người chơi mỗi 1.5s
    if (user && matchIdRef.current) {
      flushTimerRef.current = setInterval(() => {
        flushEventsToServer();
      }, 1500);
    }

    // Chạy đồng hồ song song cho lịch sự kiện của Bản sao
    if (nextOpponent.mode === 'friend_copy' && copyScheduleRef.current.length > 0) {
      copyTimerRef.current = setInterval(() => {
        if (matchEndedRef.current) return;
        const elapsed = Date.now() - matchStartMsRef.current;
        while (
          copyIdxRef.current < copyScheduleRef.current.length &&
          copyScheduleRef.current[copyIdxRef.current].atMs <= elapsed
        ) {
          const ev = copyScheduleRef.current[copyIdxRef.current];
          copyIdxRef.current += 1;
          triggeredCopyEventsRef.current.push(ev);
          applyRaceUpdate('copy', Boolean(ev.correct), elapsed);
          if (playerHpRef.current <= 0 || opponentHpRef.current <= 0) break;
        }
      }, 120);
    }
  }

  function handlePlayerEvent(correct, targetWord) {
    if (matchResult || matchEndedRef.current) return;
    if (targetWord) {
      recordQuestionResult({ targetWords: [normalizeWordId(targetWord)] }, correct, gameRunSetRef.current, gameRules);
    }
    const atMs = Math.max(0, Date.now() - matchStartMsRef.current);
    const ev = { atMs, correct };
    playerEventsRef.current.push(ev);
    pendingEventsRef.current.push(ev);

    const nextScore = matchScoreRef.current + (correct ? 1 : 0);
    const nextRounds = matchRoundsRef.current + 1;
    matchScoreRef.current = nextScore;
    matchRoundsRef.current = nextRounds;
    setMatchScore(nextScore);
    setMatchRounds(nextRounds);

    applyRaceUpdate('player', correct, atMs);
  }

  function handleCorrect(targetWord) {
    handlePlayerEvent(true, targetWord);
  }

  function handleWrong(targetWord) {
    handlePlayerEvent(false, targetWord);
  }

  async function triggerMatchEnd(result, finalScore, finalRounds, endAtMs) {
    if (matchEndedRef.current) return;
    matchEndedRef.current = true;
    clearAllTimers();
    setMatchResult(result);

    if (result === 'victory') {
      play('perfect');
      onQuizComplete('vocab', finalScore, finalRounds);
    } else {
      play('wrong');
    }

    const mId = matchIdRef.current;
    if (user && mId) {
      setRewardLoading(true);
      const remainingBatch = pendingEventsRef.current.splice(0, pendingEventsRef.current.length);
      try {
        const res = await authFetch(`/api/minigame/${mId}/finish`, {
          method: 'POST',
          body: JSON.stringify({
            endAtMs: endAtMs ?? Math.max(0, Date.now() - matchStartMsRef.current),
            events: remainingBatch.length > 0 ? remainingBatch : undefined,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const serverOutcome = data.winner === 'player' ? 'victory' : (data.winner === 'copy' ? 'defeat' : 'draw');
          setMatchResult(serverOutcome);
          if (typeof data.playerHp === 'number') setPlayerHp(data.playerHp);
          if (typeof data.copyHp === 'number') setOpponentHp(data.copyHp);
          if (data.wallet && typeof syncWallet === 'function') syncWallet(data.wallet);
          if (typeof data.practiceDailyRemaining === 'number') {
            setPracticeRemaining(data.practiceDailyRemaining);
          }
          const earned = Number(data.rewardMilk || 0);
          setServerRewardMilk(earned);
          setRewardLoading(false);
          showToast(
            earned > 0
              ? (serverOutcome === 'victory' ? `🏆 Hoàn thành xuất sắc! +${earned} 🥛` : `+${earned} 🥛 Sữa Luyện tập!`)
              : (serverOutcome === 'victory' ? '🏆 Hoàn thành xuất sắc! (Đã đạt trần Sữa hôm nay)' : 'Chưa vượt qua — thử lại nhé!'),
            serverOutcome === 'victory' ? 'success' : 'info'
          );
          return;
        }
      } catch {
        // fallback toast below
      } finally {
        setRewardLoading(false);
      }
    }
    setServerRewardMilk(0);
    showToast(result === 'victory' ? '🏆 Hoàn thành xuất sắc!' : 'Chưa vượt qua — thử lại nhé!', result === 'victory' ? 'success' : 'info');
  }

  function openOpponentPicker(id) {
    setPickerGameId(id);
    loadOpponents(id);
  }

  const pickerGameMeta = useMemo(
    () => GAMES.find((g) => g.id === pickerGameId) || null,
    [pickerGameId]
  );

  if (!game) {
    return (
      <div className="fade-in">
        <div className="text-center mb-4">
          <h2 className="fw-bold"><Icon name="gamepad" size={32} /> Mini Games</h2>
          <p className="text-muted">Ôn từ vựng và luyện phản xạ tiếng Anh mỗi ngày cùng Cowdi Jr. hoặc bản sao của bạn bè!</p>
          {preselectedFriendParam && (
            <div className="alert alert-primary py-2 px-3 d-inline-block small mb-2">
              Đã chọn sẵn bạn bè — hãy bấm vào một mini game bên dưới để bắt đầu!
            </div>
          )}
          <div>
            <div className="d-inline-flex align-items-center gap-2 book-slip" style={{ fontSize: '.9rem' }}>
              <Icon name="star" size={18} />
              <span>Sữa Luyện tập hôm nay: <b>{GAME_XP_DAILY_CAP - practiceRemaining}/{GAME_XP_DAILY_CAP}</b></span>
              <div className="book-bar" style={{ width: 90 }}><i style={{ width: `${Math.round(((GAME_XP_DAILY_CAP - practiceRemaining) / GAME_XP_DAILY_CAP) * 100)}%` }} /></div>
              {practiceRemaining === 0 && <small className="text-muted">— hết trần hôm nay, quay lại ngày mai nhé!</small>}
            </div>
          </div>
        </div>
        <div className="topic-cards-grid" style={{ maxWidth: 780, margin: '0 auto' }}>
          {GAMES.map((g) => (
            <div
              key={g.id}
              className="topic-card-item"
              style={{
                '--card-bg': g.bg,
                '--card-border': g.border,
                '--card-banner': g.banner,
              }}
              onClick={() => openOpponentPicker(g.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openOpponentPicker(g.id); }}
            >
              {/* Inner Illustration Frame with Glass Reflection */}
              <div className="topic-card-frame">
                <img
                  src={g.art}
                  alt={g.title}
                  className="topic-card-art"
                  loading="lazy"
                />
              </div>

              {/* Middle Pill Banner */}
              <div className="topic-card-banner">
                <span className="topic-card-banner-decor">◆</span>
                <span className="topic-card-banner-title">{g.enTitle || g.title}</span>
                <span className="topic-card-banner-decor">◆</span>
              </div>

              {/* Bottom Footer */}
              <div className="topic-card-footer">
                <div className="topic-card-footer-left">
                  <span className="topic-card-vi">{g.title}</span>
                  <span className="topic-card-lessons">
                    <i className="fas fa-gamepad me-1"></i>{g.badge}
                  </span>
                </div>
                <div className="topic-card-footer-right">
                  <span className="topic-card-count">+🥛</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <OpponentPickerSheet
          gameMeta={pickerGameMeta}
          opponents={opponents}
          loading={opponentsLoading}
          selectedKey={selectedOpponentKey}
          onSelect={setSelectedOpponentKey}
          onStart={() => launchGameMatch(pickerGameId, selectedOpponentKey)}
          onClose={() => setPickerGameId(null)}
          starting={startingMatch}
          isLoggedIn={Boolean(user)}
        />
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <button
          className="btn btn-outline-secondary btn-sm"
          onClick={() => {
            clearAllTimers();
            setGame(null);
          }}
        >
          ← Quay lại
        </button>
        {activeOpponent?.mode === 'friend_copy' && activeOpponent.label && (
          <span className={`badge ${tierBadgeClass(activeOpponent.tier)}`}>
            {activeOpponent.label}
          </span>
        )}
      </div>

      <MiniGameArena
        playerHp={playerHp}
        opponentHp={opponentHp}
        battleAnim={battleAnim}
        damagePopup={damagePopup}
        copyStumble={copyStumble}
        myPetImg={myPetImg}
        myPetEmoji={myPetInfo.emoji}
        myPetName={myPetInfo.name}
        myPetSpeciesId={myPetInfo.speciesId}
        myPetEvolution={myPetInfo.evolution}
        opponent={activeOpponent}
      />

      {matchResult ? (
        <MiniGameResultCard
          matchResult={matchResult}
          score={matchScore}
          rounds={matchRounds}
          rewardMilk={serverRewardMilk}
          rewardLoading={rewardLoading}
          opponent={activeOpponent}
          onRestart={() => launchGameMatch(
            game,
            activeOpponent?.mode === 'friend_copy' ? String(activeOpponent.friendId) : 'cowdi_jr'
          )}
          onChangeOpponent={() => {
            const currentGame = game;
            clearAllTimers();
            setGame(null);
            openOpponentPicker(currentGame);
          }}
          onContinueLearning={() => navigate('/learning-path')}
        />
      ) : (
        <>
          {game === 'word-catch' && <WordCatchGame key={gameKey} onCorrect={handleCorrect} onWrong={handleWrong} />}
          {game === 'sentence-puzzle' && <SentencePuzzleGame key={gameKey} onCorrect={handleCorrect} onWrong={handleWrong} />}
          {game === 'memory-match' && <MemoryMatchGame key={gameKey} onCorrect={handleCorrect} onWrong={handleWrong} />}
          {game === 'spelling-bee' && <SpellingBeeGame key={gameKey} onCorrect={handleCorrect} onWrong={handleWrong} />}
          {game === 'speed-match' && <SpeedMatchGame key={gameKey} onCorrect={handleCorrect} onWrong={handleWrong} />}
          {game === 'word-scramble' && <WordScrambleGame key={gameKey} onCorrect={handleCorrect} onWrong={handleWrong} />}
        </>
      )}
    </div>
  );
}

// ── Word Catch Game ──────────────────────────────────────────────────────────
function WordCatchGame({ onCorrect, onWrong }) {
  const { play } = useSound();

  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [current, setCurrent] = useState(null);
  const [options, setOptions] = useState([]);
  const [answered, setAnswered] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef(null);

  const generateRound = useCallback(() => {
    const shuffled = shuffle(ALL_VOCAB);
    const word = shuffled[0];
    const wrongOptions = shuffled.slice(1, 4).map((w) => w.meaning);
    const allOptions = shuffle([...wrongOptions, word.meaning]);
    setCurrent(word);
    setOptions(allOptions);
    setAnswered(null);
    setTimeLeft(8);
  }, []);

  useEffect(() => { generateRound(); }, []);

  // Auto-speak word when new round starts
  useEffect(() => { if (current) speakText(current.word); }, [current]);

  useEffect(() => {
    if (answered !== null || !current) return;
    if (timeLeft > 0) {
      if (timeLeft <= 3) play('tickUrgent'); else play('tick');
      timerRef.current = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
      return () => clearTimeout(timerRef.current);
    }
    // Time out
    play('wrong');
    onWrong?.(current?.word);
    setAnswered(-1);
    setTimeout(() => nextRound(), 1200);
  }, [timeLeft, answered, current]);

  function handleAnswer(meaning) {
    if (answered !== null) return;
    const correct = meaning === current.meaning;
    setAnswered(meaning);
    if (correct) { setScore((s) => s + 1); play('correct'); onCorrect?.(current?.word); }
    else { play('wrong'); onWrong?.(current?.word); }
    setTimeout(() => nextRound(), 1000);
  }

  function nextRound() {
    setRound((r) => r + 1);
    generateRound();
  }

  if (!current) return null;

  return (
    <div style={{ maxWidth: 500, margin: '0 auto' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small fw-semibold">Câu {round + 1}</span>
        <span className="badge bg-warning text-dark">Điểm: {score}</span>
        <span className={`badge ${timeLeft <= 3 ? 'bg-danger' : 'bg-secondary'}`}><Icon name="timer" size={12} /> {timeLeft}s</span>
      </div>

      {/* Falling word */}
      <div className="card shadow-sm mb-4 text-center" style={{ animation: 'wordFall 0.5s ease-out' }}>
        <div className="card-body py-4">
          <div className="d-flex align-items-center justify-content-center gap-2 mb-1">
            <div className="fs-3 fw-bold text-cowdi-primary">{current.word}</div>
            <SpeakBtn text={current.word} />
          </div>
          {current.phonetic && <div className="text-muted small">{current.phonetic}</div>}
        </div>
      </div>

      {/* Options */}
      <div className="row g-2">
        {options.map((opt, i) => {
          let cls = 'btn w-100 fw-bold';
          if (answered !== null) {
            cls += opt === current.meaning ? ' btn-success' : opt === answered ? ' btn-danger' : ' btn-outline-secondary';
          } else {
            cls += ' btn-outline-primary';
          }
          return (
            <div className="col-6" key={i}>
              <button className={cls} onClick={() => handleAnswer(opt)} disabled={answered !== null}>
                {opt}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Sentence Puzzle Game ─────────────────────────────────────────────────────
function SentencePuzzleGame({ onCorrect, onWrong }) {
  const { play } = useSound();

  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [current, setCurrent] = useState(null);
  const [shuffledWords, setShuffledWords] = useState([]);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);

  const generateRound = useCallback(() => {
    const sentence = shuffle(ALL_SENTENCES)[0];
    const words = sentence.en.split(' ');
    const mixed = shuffle(words);
    setCurrent(sentence);
    setShuffledWords(mixed.map((w, i) => ({ word: w, id: `${w}_${i}` })));
    setSelected([]);
    setResult(null);
  }, []);

  useEffect(() => { generateRound(); }, []);

  function toggleWord(wordObj) {
    if (result !== null) return;
    play('pop');
    if (selected.find((s) => s.id === wordObj.id)) {
      setSelected(selected.filter((s) => s.id !== wordObj.id));
    } else {
      setSelected([...selected, wordObj]);
    }
  }

  function checkAnswer() {
    const answer = selected.map((s) => s.word).join(' ');
    const correct = answer === current.en;
    setResult(correct);
    if (correct) { setScore((s) => s + 1); play('correct'); onCorrect?.(); }
    else { play('wrong'); onWrong?.(); }
    setTimeout(() => {
      setRound((r) => r + 1);
      generateRound();
    }, 1500);
  }

  if (!current) return <div className="text-center text-muted">Đang tải...</div>;

  const remaining = shuffledWords.filter((w) => !selected.find((s) => s.id === w.id));

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small fw-semibold">Câu {round + 1}</span>
        <span className="badge bg-warning text-dark">Điểm: {score}</span>
      </div>

      {/* Vietnamese hint */}
      <div className="card shadow-sm mb-3">
        <div className="card-body text-center py-3">
          <div className="text-muted small">Dịch câu này sang tiếng Anh:</div>
          <div className="fs-5 fw-bold">{current.vi}</div>
          {result !== null && (
            <div className="d-flex align-items-center justify-content-center gap-2 mt-2">
              <span className="text-muted small fst-italic">{current.en}</span>
              <SpeakBtn text={current.en} label={<><Icon name="sound" size={16} /> Nghe câu</>} size="sm" />
            </div>
          )}
        </div>
      </div>

      {/* Answer area */}
      <div className="card shadow-sm mb-3" style={{ minHeight: 60 }}>
        <div className="card-body d-flex gap-2 flex-wrap py-2">
          {selected.length === 0 ? (
            <span className="text-muted small">Nhấn vào các từ bên dưới để ghép câu...</span>
          ) : (
            selected.map((s) => (
              <button key={s.id}
                className={`btn btn-sm ${result === true ? 'btn-success' : result === false ? 'btn-danger' : 'btn-cowdi-primary'}`}
                onClick={() => toggleWord(s)}>
                {s.word}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Word bank */}
      <div className="d-flex gap-2 flex-wrap mb-3 justify-content-center">
        {remaining.map((w) => (
          <button key={w.id} className="btn btn-sm btn-outline-secondary" onClick={() => toggleWord(w)}>
            {w.word}
          </button>
        ))}
      </div>

      {result !== null && (
        <div className={`text-center fw-bold mb-3 ${result ? 'text-success' : 'text-danger'}`}>
          {result ? <><Icon name="check" size={18} /> Chính xác!</> : <><Icon name="x" size={18} /> Đáp án: {current.en}</>}
        </div>
      )}

      {/* Check button */}
      {result === null && selected.length > 0 && (
        <div className="text-center">
          <button className="btn btn-cowdi-primary" onClick={checkAnswer}>
            ✓ Kiểm tra
          </button>
        </div>
      )}
    </div>
  );
}

// ── Memory Match Game ────────────────────────────────────────────────────────
function MemoryMatchGame({ onCorrect, onWrong }) {
  const { play } = useSound();

  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState(new Set());
  const [moves, setMoves] = useState(0);
  const [lockBoard, setLockBoard] = useState(false);
  const pairCount = 6;

  useEffect(() => { initGame(); }, []);

  function initGame() {
    const words = shuffle(ALL_VOCAB).slice(0, pairCount);
    const cardPairs = words.flatMap((w, i) => [
      { id: `en_${i}`, pairId: i, text: w.word, type: 'en' },
      { id: `vi_${i}`, pairId: i, text: w.meaning, type: 'vi' },
    ]);
    setCards(shuffle(cardPairs));
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setLockBoard(false);
  }

  function handleFlip(idx) {
    if (lockBoard || flipped.includes(idx) || matched.has(cards[idx].pairId)) return;
    play('flip');
    // Speak English card text when revealed
    if (cards[idx].type === 'en') speakText(cards[idx].text);
    const newFlipped = [...flipped, idx];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      setLockBoard(true);
      const [a, b] = newFlipped;
      if (cards[a].pairId === cards[b].pairId) {
        play('correct');
        onCorrect?.();
        const newMatched = new Set(matched);
        newMatched.add(cards[a].pairId);
        setMatched(newMatched);
        setFlipped([]);
        setLockBoard(false);
        if (newMatched.size === pairCount) {
          setTimeout(() => {
            play('celebration');
            initGame();
          }, 800);
        }
      } else {
        play('wrong');
        onWrong?.();
        setTimeout(() => { setFlipped([]); setLockBoard(false); }, 800);
      }
    }
  }

  return (
    <div style={{ maxWidth: 500, margin: '0 auto' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small fw-semibold">Đã ghép: {matched.size}/{pairCount} cặp</span>
        <span className="badge bg-secondary">Lượt: {moves}</span>
      </div>
      <div className="row g-2">
        {cards.map((card, i) => {
          const isFlipped = flipped.includes(i) || matched.has(card.pairId);
          return (
            <div className="col-4 col-md-3" key={card.id}>
              <div
                className={`card text-center shadow-sm ${isFlipped ? (matched.has(card.pairId) ? 'border-success' : 'border-primary') : ''}`}
                style={{ cursor: isFlipped ? 'default' : 'pointer', minHeight: 70, transition: 'all 0.2s', opacity: matched.has(card.pairId) ? 0.6 : 1 }}
                onClick={() => handleFlip(i)}
              >
                <div className="card-body p-2 d-flex align-items-center justify-content-center">
                  {isFlipped ? (
                    <div className="d-flex flex-column align-items-center gap-1">
                      <span className={`fw-bold small ${card.type === 'en' ? 'text-primary' : 'text-success'}`}>{card.text}</span>
                      {card.type === 'en' && (
                        <button className="btn btn-link p-0" style={{ fontSize: '0.75rem', lineHeight: 1 }}
                          onClick={(e) => { e.stopPropagation(); speakText(card.text); }} title="Nghe">
                          <Icon name="sound" size={14} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="fs-4"><Icon name="question" size={24} /></span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Spelling Bee Game ────────────────────────────────────────────────────────
function SpellingBeeGame({ onCorrect, onWrong }) {
  const { play } = useSound();

  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [current, setCurrent] = useState(null);
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null); // true/false/null
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef(null);

  const generateRound = useCallback(() => {
    // Pick words with 3-10 chars for reasonable spelling
    const pool = ALL_VOCAB.filter((w) => w.word.length >= 3 && w.word.length <= 12);
    const word = shuffle(pool)[0];
    setCurrent(word);
    setInput('');
    setResult(null);
    setShowHint(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  useEffect(() => { generateRound(); }, []);

  const speakWord = useCallback((text, rate = 0.75) => {
    speakQuiet(text, { lang: 'en', rate, scope: 'shared-minigame' });
  }, []);

  useEffect(() => {
    if (current) speakWord(current.word);
  }, [current]);

  function checkSpelling() {
    if (!input.trim()) return;
    const isCorrect = input.trim().toLowerCase() === current.word.toLowerCase();
    setResult(isCorrect);
    if (isCorrect) {
      setScore((s) => s + 1);
      play('correct');
      onCorrect?.();
    } else {
      play('wrong');
      onWrong?.();
    }
    setTimeout(() => {
      setRound((r) => r + 1);
      generateRound();
    }, 1500);
  }

  if (!current) return null;

  return (
    <div style={{ maxWidth: 500, margin: '0 auto' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small fw-semibold">Từ {round + 1}</span>
        <span className="badge bg-warning text-dark">Điểm: {score}</span>
      </div>

      <div className="card shadow-sm mb-3">
        <div className="card-body text-center py-4">
          <div className="fs-1 mb-2 emoji-big"><Icon name="bee" size={44} /></div>
          <p className="text-muted mb-2">Nghĩa: <strong>{current.meaning}</strong></p>
          {current.phonetic && <p className="text-muted small mb-2">{current.phonetic}</p>}
          <div className="d-flex gap-2 justify-content-center mb-3">
            <button className="btn btn-cowdi-primary" onClick={() => speakWord(current.word)}>
              <Icon name="sound" size={18} /> Nghe
            </button>
            <button className="btn btn-outline-cowdi" onClick={() => speakWord(current.word, 0.45)}>
              <Icon name="snail" size={18} /> Chậm
            </button>
            <button className="btn btn-outline-secondary" onClick={() => setShowHint(true)} disabled={showHint}>
              <Icon name="bulb" size={18} /> Gợi ý
            </button>
          </div>
          {showHint && (
            <div className="alert alert-light py-1 mb-3">
              <small>{current.word[0]}{'_'.repeat(current.word.length - 2)}{current.word[current.word.length - 1]} ({current.word.length} chữ cái)</small>
            </div>
          )}
          <div className="input-group" style={{ maxWidth: 300, margin: '0 auto' }}>
            <input
              ref={inputRef}
              type="text"
              className={`form-control text-center fw-bold ${result === true ? 'is-valid' : result === false ? 'is-invalid' : ''}`}
              placeholder="Nhập từ..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && result === null && checkSpelling()}
              disabled={result !== null}
              autoComplete="off"
              spellCheck="false"
            />
            <button className="btn btn-cowdi-primary" onClick={checkSpelling} disabled={result !== null || !input.trim()}>
              ✓
            </button>
          </div>
          {result === false && (
            <div className="text-danger small mt-2">Đáp án: <strong>{current.word}</strong></div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Speed Match Game ─────────────────────────────────────────────────────────
function SpeedMatchGame({ onCorrect, onWrong }) {
  const { play } = useSound();

  const [phase, setPhase] = useState('ready'); // ready | playing
  const [current, setCurrent] = useState(null);   // { word, meaning, ... }
  const [choices, setChoices] = useState([]);      // 4 options
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [total, setTotal] = useState(0);
  const [qTimer, setQTimer] = useState(5);         // per-question countdown
  const [flash, setFlash] = useState(null);        // null | 'correct' | 'wrong'
  const [frozen, setFrozen] = useState(false);     // 400ms button lock after new question
  const [selected, setSelected] = useState(null);  // index of tapped choice
  const qRef = useRef(null);

  function generateQuestion() {
    const pool = shuffle(ALL_VOCAB);
    const correct = pool[0];
    const opts = shuffle([correct, ...pool.slice(1, 4)]);
    setCurrent(correct);
    setChoices(opts);
    setQTimer(5);
    setFlash(null);
    setSelected(null);
    setFrozen(true);
    setTimeout(() => setFrozen(false), 400);
    speakText(correct.word);
  }

  function startGame() {
    setPhase('playing');
    setScore(0);
    setStreak(0);
    setTotal(0);
    generateQuestion();
  }

  // Per-question 5s countdown → auto-skip on timeout
  useEffect(() => {
    if (phase !== 'playing' || flash !== null) return;
    if (qTimer <= 0) {
      setFlash('wrong');
      setTotal((t) => t + 1);
      setStreak(0);
      play('wrong');
      onWrong?.();
      setTimeout(generateQuestion, 800);
      return;
    }
    qRef.current = setTimeout(() => setQTimer((t) => t - 1), 1000);
    return () => clearTimeout(qRef.current);
  }, [qTimer, phase, flash]);

  function handleChoice(idx) {
    if (frozen || phase !== 'playing' || flash !== null) return;
    clearTimeout(qRef.current);
    setSelected(idx);
    setTotal((t) => t + 1);
    if (choices[idx]?.word === current?.word) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
      setFlash('correct');
      play('correct');
      onCorrect?.();
    } else {
      setStreak(0);
      setFlash('wrong');
      play('wrong');
      onWrong?.();
    }
    setTimeout(generateQuestion, 800);
  }

  if (phase === 'ready') {
    return (
      <div className="text-center py-5" style={{ maxWidth: 420, margin: '0 auto' }}>
        <div className="fs-1 mb-3 emoji-big"><Icon name="bolt" size={44} /></div>
        <h4 className="fw-bold">Tốc độ ánh sáng</h4>
        <p className="text-muted mb-1">Từ tiếng Anh hiện lên — chọn <strong>nghĩa đúng</strong> trong 4 đáp án.</p>
        <p className="text-muted">Mỗi câu có <strong>5 giây</strong>. Trả lời nhanh và chính xác để vượt qua thử thách!</p>
        <button className="btn btn-cowdi-primary btn-lg" onClick={startGame}><Icon name="rocket" size={20} /> Bắt đầu!</button>
      </div>
    );
  }

  const qPct = (qTimer / 5) * 100;
  const qColor = qTimer <= 2 ? '#e17055' : qTimer <= 3 ? '#fdcb6e' : '#00b894';

  return (
    <div style={{ maxWidth: 500, margin: '0 auto' }}>
      {/* Header bar */}
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="text-muted small fw-semibold">Câu {total + 1}</span>
        <span className="badge bg-warning text-dark fs-6"><Icon name="check" size={14} /> {score}</span>
        {streak >= 3 && <span className="badge bg-danger fs-6"><Icon name="fire" size={14} /> {streak}</span>}
      </div>

      {/* Per-question timer bar */}
      <div className="progress mb-3" style={{ height: 6 }}>
        <div
          className="progress-bar"
          style={{ width: `${qPct}%`, backgroundColor: qColor, transition: 'width 1s linear, background-color 0.3s' }}
        />
      </div>

      {/* Word card */}
      {current && (
        <div
          className={`card shadow-sm mb-3 border-2 ${flash === 'correct' ? 'border-success bg-success bg-opacity-10' : flash === 'wrong' ? 'border-danger bg-danger bg-opacity-10' : 'border-0'}`}
          style={{ transition: 'background 0.2s' }}
        >
          <div className="card-body text-center py-4">
            <div className="d-flex align-items-center justify-content-center gap-2">
              <h2 className="fw-bold text-cowdi-primary mb-0">{current.word}</h2>
              <SpeakBtn text={current.word} />
            </div>
            {flash === 'correct' && <div className="text-success fw-bold mt-2"><Icon name="check" size={16} /> Chính xác!</div>}
            {flash === 'wrong' && selected !== null && (
              <div className="text-danger small mt-2"><Icon name="x" size={14} /> Đáp án đúng: <strong>{current.meaning}</strong></div>
            )}
            {flash === 'wrong' && selected === null && (
              <div className="text-danger small mt-2"><Icon name="clock" size={14} /> Hết giờ! Đáp án: <strong>{current.meaning}</strong></div>
            )}
          </div>
        </div>
      )}

      {/* 4 choices */}
      <div className="row g-2">
        {choices.map((c, i) => {
          let variant = 'outline-secondary';
          if (flash !== null) {
            if (c.word === current?.word) variant = 'success';
            else if (i === selected && flash === 'wrong') variant = 'danger';
          }
          return (
            <div className="col-6" key={i}>
              <button
                className={`btn btn-${variant} w-100 text-start py-2 px-3`}
                style={{ fontSize: '0.88rem', minHeight: 52, opacity: frozen ? 0.6 : 1 }}
                onClick={() => handleChoice(i)}
                disabled={frozen || flash !== null}
              >
                {c.meaning}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Word Scramble Game ───────────────────────────────────────────────────────
function WordScrambleGame({ onCorrect, onWrong }) {
  const { play } = useSound();

  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [current, setCurrent] = useState(null);
  const [scrambled, setScrambled] = useState([]);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);

  const generateRound = useCallback(() => {
    const pool = ALL_VOCAB.filter((w) => w.word.length >= 4 && w.word.length <= 10 && /^[a-zA-Z]+$/.test(w.word));
    const word = shuffle(pool)[0];
    let letters = shuffle(word.word.split(''));
    // Ensure scrambled != original
    let attempts = 0;
    while (letters.join('') === word.word && attempts < 10) {
      letters = shuffle(word.word.split(''));
      attempts++;
    }
    setCurrent(word);
    setScrambled(letters.map((ch, i) => ({ ch, id: `${ch}_${i}` })));
    setSelected([]);
    setResult(null);
  }, []);

  useEffect(() => { generateRound(); }, []);

  function toggleLetter(letterObj) {
    if (result !== null) return;
    play('pop');
    if (selected.find((s) => s.id === letterObj.id)) {
      setSelected(selected.filter((s) => s.id !== letterObj.id));
    } else {
      const newSelected = [...selected, letterObj];
      setSelected(newSelected);
      // Auto-check when all letters placed
      if (newSelected.length === scrambled.length) {
        const answer = newSelected.map((s) => s.ch).join('');
        const correct = answer.toLowerCase() === current.word.toLowerCase();
        setResult(correct);
        if (correct) { setScore((s) => s + 1); play('correct'); onCorrect?.(); }
        else { play('wrong'); onWrong?.(); }
        setTimeout(() => {
          setRound((r) => r + 1);
          generateRound();
        }, 1200);
      }
    }
  }

  if (!current) return null;

  const remaining = scrambled.filter((l) => !selected.find((s) => s.id === l.id));

  return (
    <div style={{ maxWidth: 500, margin: '0 auto' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="text-muted small fw-semibold">Từ {round + 1}</span>
        <span className="badge bg-warning text-dark">Điểm: {score}</span>
      </div>

      <div className="card shadow-sm mb-3">
        <div className="card-body text-center py-4">
          <p className="text-muted mb-2">Nghĩa: <strong>{current.meaning}</strong></p>
          {current.phonetic && <p className="text-muted small mb-1">{current.phonetic}</p>}
          {result !== null && (
            <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
              <span className="text-muted small fst-italic">{current.word}</span>
              <SpeakBtn text={current.word} label={<Icon name="sound" size={16} />} />
              <SpeakBtn text={current.word} rate={0.5} label={<Icon name="snail" size={16} />} />
            </div>
          )}

          {/* Answer slots */}
          <div className="d-flex gap-1 justify-content-center mb-3 flex-wrap">
            {selected.length > 0 ? selected.map((s) => (
              <button key={s.id}
                className={`btn btn-sm fw-bold ${result === true ? 'btn-success' : result === false ? 'btn-danger' : 'btn-cowdi-primary'}`}
                style={{ width: 36, height: 40, fontSize: '1.1rem' }}
                onClick={() => toggleLetter(s)} disabled={result !== null}>
                {s.ch}
              </button>
            )) : (
              scrambled.map((_, i) => (
                <div key={i} className="border rounded d-inline-flex align-items-center justify-content-center"
                  style={{ width: 36, height: 40, borderStyle: 'dashed' }}>
                  <span className="text-muted">_</span>
                </div>
              ))
            )}
          </div>

          {result === false && (
            <div className="text-danger small mb-2">Đáp án: <strong>{current.word}</strong></div>
          )}

          {/* Letter bank */}
          <div className="d-flex gap-1 justify-content-center flex-wrap">
            {remaining.map((l) => (
              <button key={l.id}
                className="btn btn-outline-secondary fw-bold"
                style={{ width: 40, height: 44, fontSize: '1.2rem' }}
                onClick={() => toggleLetter(l)}>
                {l.ch}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

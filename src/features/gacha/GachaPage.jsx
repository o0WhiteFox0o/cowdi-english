import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useUser } from '../../hooks/useUser';
import { usePet } from '../../hooks/usePet';
import { PET_REGISTRY } from '../../data/pets';
import { GACHA_CONFIG, isPetImageComplete } from '../../../shared/game-config';
import Icon from '../../components/Icon';

const TIER_RANK = { common: 1, rare: 2, epic: 3, limited: 4 };
const TIER_COLOR = {
  common: '#94a3b8',
  rare: '#0ea5e9',
  epic: '#8b5cf6',
  limited: '#f59e0b',
};
const TIER_LABEL = {
  common: 'Thường',
  rare: 'Hiếm',
  epic: 'Sử thi',
  limited: 'Giới hạn',
};

function formatPct(val) {
  return `${(Number(val || 0) * 100).toFixed(2).replace('.', ',')}%`;
}

function groupHistoryRows(rows = []) {
  const groups = [];
  const byBatch = new Map();
  for (const h of rows) {
    if (h.batch_ref) {
      let grp = byBatch.get(h.batch_ref);
      if (!grp) {
        grp = { type: 'batch', batchRef: h.batch_ref, createdAt: h.created_at, items: [] };
        byBatch.set(h.batch_ref, grp);
        groups.push(grp);
      }
      grp.items.push(h);
    } else {
      groups.push({ type: 'single', item: h });
    }
  }
  return groups;
}

function formatHistoryReward(h) {
  if (h.reward_type === 'pet') return PET_REGISTRY[h.reward_id]?.name || h.reward_id;
  if (h.reward_type === 'gift_card') return `Thẻ tặng: ${PET_REGISTRY[h.reward_id]?.name || h.reward_id}`;
  if (h.reward_type === 'cosmetic') return `Trang trí: ${h.reward_id}`;
  if (h.reward_type === 'milk') return `${h.reward_amount} Sữa`;
  if (h.reward_type === 'gem') return `+${h.reward_amount} Gem`;
  if (h.reward_type === 'stone_shard') return `${h.reward_amount} Mảnh đá`;
  if (h.reward_type === 'arena_ticket') return `${h.reward_amount} Vé đấu`;
  if (h.reward_type === 'streak_shield') return `${h.reward_amount} Khăn giữ lửa`;
  return `${h.reward_amount} ${h.reward_type}`;
}

export default function GachaPage() {
  const navigate = useNavigate();
  const { user, authFetch } = useAuth();
  const { userData, refreshWallet, showToast } = useUser();
  const { setPetData } = usePet();

  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [buying, setBuying] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [claimingBanner, setClaimingBanner] = useState(false);
  const [lastOutcomes, setLastOutcomes] = useState([]);
  const [showAllDetails, setShowAllDetails] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'pull10' | 'buy10', message }
  const [tab, setTab] = useState('machine'); // 'machine' | 'rates' | 'history'

  async function fetchInfo({ silent = false } = {}) {
    if (!user) {
      setLoading(false);
      setLoadError(null);
      return;
    }
    if (!silent) setLoading(true);
    setLoadError(null);
    try {
      const res = await authFetch('/api/gacha/info');
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setInfo(data);
        setLoadError(null);
      } else {
        setLoadError(data.error || `Không tải được Gacha (mã ${res.status}).`);
      }
    } catch {
      setLoadError('Không thể kết nối máy chủ Gacha.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchInfo();
  }, [user?.id]);

  // Người mới có lời mời đang chờ chọn ⇒ lượt quay khởi đầu nằm ở trang mời, không phải ở đây
  const [pendingStarterInvite, setPendingStarterInvite] = useState(null);
  useEffect(() => {
    if (!user) { setPendingStarterInvite(null); return undefined; }
    let alive = true;
    authFetch('/api/starter/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((st) => { if (alive) setPendingStarterInvite(st?.pendingInvite || null); })
      .catch(() => {});
    return () => { alive = false; };
  }, [user?.id]);

  // Chỉ hiển thị các pet đủ 5/5 hình trong bể Gacha
  const readyEpicPets = useMemo(() => {
    const ids = info?.pools?.epic || [];
    return ids.map((id) => PET_REGISTRY[id]).filter((p) => p && isPetImageComplete(p));
  }, [info]);

  const readyLimitedPets = useMemo(() => {
    const ids = info?.pools?.limited || [];
    return ids.map((id) => PET_REGISTRY[id]).filter((p) => p && isPetImageComplete(p));
  }, [info]);

  const historyGroups = useMemo(() => groupHistoryRows(info?.history || []), [info?.history]);

  async function executeBuyTicket(count = 1) {
    if (buying || pulling) return;
    setBuying(true);
    try {
      const res = await authFetch('/api/gacha/buy-ticket', {
        method: 'POST',
        body: JSON.stringify({ count }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || 'Không mua được vé Gacha.', 'warning');
      } else {
        showToast?.(`Đã mua +${count} Vé Gacha!`, 'success');
        setInfo((prev) => (prev ? { ...prev, wallet: data.wallet } : prev));
        refreshWallet?.();
      }
    } catch {
      showToast?.('Lỗi kết nối khi mua vé.', 'danger');
    } finally {
      setBuying(false);
    }
  }

  async function executePull(count = 1) {
    if (pulling || buying) return;
    setPulling(true);
    setLastOutcomes([]);
    setShowAllDetails(false);
    try {
      const res = await authFetch('/api/gacha/pull', {
        method: 'POST',
        body: JSON.stringify({ count }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || 'Không quay được Gacha.', 'warning');
      } else {
        const list = Array.isArray(data.outcomes) && data.outcomes.length > 0
          ? data.outcomes
          : (data.outcome ? [data.outcome] : []);
        setLastOutcomes(list);
        if (data.wallet || data.pity) {
          setInfo((prev) => (prev ? {
            ...prev,
            wallet: data.wallet || prev.wallet,
            pity: data.pity || prev.pity,
          } : prev));
        }
        const grantedList = Array.isArray(data.grantedPets) && data.grantedPets.length > 0
          ? data.grantedPets
          : (data.grantedPet?.instanceId ? [data.grantedPet] : []);
        if (grantedList.length > 0) {
          setPetData((prev) => {
            const nextCol = { ...(prev?.collection || {}) };
            for (const pet of grantedList) {
              if (pet?.instanceId) nextCol[pet.instanceId] = pet;
            }
            return { ...prev, collection: nextCol };
          });
        }
        refreshWallet?.();
        await fetchInfo({ silent: true });
      }
    } catch {
      showToast?.('Lỗi kết nối khi quay Gacha.', 'danger');
    } finally {
      setPulling(false);
    }
  }

  async function handleClaimBanner(target) {
    if (claimingBanner) return;
    setClaimingBanner(true);
    try {
      const res = await authFetch('/api/gacha/banner/claim', {
        method: 'POST',
        body: JSON.stringify({ target }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast?.(data.error || 'Chưa đủ điều kiện nhận thưởng.', 'warning');
      } else {
        showToast?.(target === 'cowdi' ? '🐮 Đã nhận lại Cowdi!' : '🎉 Đã nhận thưởng sự kiện Banner!', 'success');
        if (data.grantedPet) {
          setPetData((prev) => ({
            ...prev,
            collection: { ...(prev?.collection || {}), [data.grantedPet.instanceId]: data.grantedPet },
            activePetId: prev?.activePetId || data.grantedPet.instanceId,
          }));
        }
        fetchInfo({ silent: true });
      }
    } catch {
      showToast?.('Lỗi kết nối khi nhận thưởng sự kiện.', 'danger');
    } finally {
      setClaimingBanner(false);
    }
  }

  if (!user) {
    return (
      <div className="text-center py-5">
        <div className="mb-2"><Icon name="ui_gacha" size={56} /></div>
        <h4 className="fw-bold">Gacha Pet Cowdi</h4>
        <p className="text-muted">Vui lòng đăng nhập để sử dụng máy quay Gacha.</p>
      </div>
    );
  }

  const sharedWallet = userData?.wallet;
  const tickets = info?.wallet?.gacha_ticket ?? sharedWallet?.gacha_ticket ?? 0;
  const gems = info?.wallet?.gem ?? sharedWallet?.gem ?? 0;
  const ticketPrice = info?.ticketPriceGem ?? GACHA_CONFIG.TICKET_PRICE_GEM;
  const multiCount = info?.multiPullCount ?? GACHA_CONFIG.MULTI_PULL_COUNT ?? 10;
  const multiPrice = ticketPrice * multiCount;
  const infoUnavailable = !info && Boolean(loadError);
  const actionsDisabled = loading || infoUnavailable;

  const pity = info?.pity || {
    sinceLimited: 0,
    sinceEpic: 0,
    limitedHard: GACHA_CONFIG.PITY?.LIMITED_HARD || 60,
    epicEvery: GACHA_CONFIG.PITY?.EPIC_PLUS_EVERY || 10,
  };
  const remainLimited = Math.max(1, pity.limitedHard - pity.sinceLimited);
  const limitedPct = Math.min(100, Math.round((pity.sinceLimited / pity.limitedHard) * 100));
  const epicPct = Math.min(100, Math.round((pity.sinceEpic / pity.epicEvery) * 100));
  const effRates = info?.effectiveRates || GACHA_CONFIG.EFFECTIVE_RATES;

  const singleOutcome = lastOutcomes.length === 1 ? lastOutcomes[0] : null;
  const wonPet = singleOutcome?.rewardType === 'pet' ? PET_REGISTRY[singleOutcome.rewardId] : null;
  const wonRarity = wonPet
    ? (GACHA_CONFIG.STARTER_POOL_RATES.find((r) => r.rarity === wonPet.rarity) || { label: wonPet.rarity, color: '#8b5cf6' })
    : null;
  const highestMultiRank = lastOutcomes.length > 1
    ? Math.max(...lastOutcomes.map((o) => TIER_RANK[o.tier] || 1))
    : 0;

  return (
    <div className="container py-3 fade-in" style={{ maxWidth: 680 }}>
      <style>{`
        @keyframes gachaTopGlow {
          0%, 100% { transform: scale(1.03); box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.35), 0 6px 14px rgba(139, 92, 246, 0.2); }
          50% { transform: scale(1.06); box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.55), 0 8px 18px rgba(139, 92, 246, 0.35); }
        }
        .gacha-multi-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 8px;
        }
        @media (max-width: 520px) {
          .gacha-multi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        .gacha-top-card {
          animation: gachaTopGlow 1.6s ease-in-out infinite;
          z-index: 1;
        }
      `}</style>

      {/* Header */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2">
          <button type="button" className="btn btn-sm btn-outline-secondary rounded-circle" onClick={() => navigate(-1)}>
            ←
          </button>
          <div>
            <h4 className="fw-bold mb-0 d-flex align-items-center gap-2"><Icon name="ui_gacha" size={26} /> Máy Quay Gacha Pet</h4>
            <div className="text-muted small">Tỉ lệ 67/22/8/3 · Bảo hiểm: Sử thi+ mỗi 10 lượt, Giới hạn ở lượt 60</div>
          </div>
        </div>
      </div>

      {pendingStarterInvite && (
        <button
          type="button"
          className="alert alert-warning w-100 text-start fw-semibold d-flex justify-content-between align-items-center mb-3 border-0 shadow-sm"
          onClick={() => navigate(`/i/${pendingStarterInvite}`)}
        >
          <span>🎁 Bạn có 1 lượt quay pet khởi đầu miễn phí</span>
          <span>→</span>
        </button>
      )}

      {/* Trạng thái đang tải lần đầu */}
      {loading && !info ? (
        <div className="card shadow-sm border-0 text-center py-5 mb-3" style={{ borderRadius: 20 }}>
          <div className="card-body">
            <div className="spinner-border text-primary mb-2" role="status" />
            <div className="text-muted small">Đang tải dữ liệu Gacha...</div>
          </div>
        </div>
      ) : infoUnavailable ? (
        <div className="card shadow-sm border-0 text-center py-4 px-3 mb-3" style={{ borderRadius: 20 }}>
          <div className="card-body">
            <div className="fs-2 mb-2">⚠️</div>
            <h5 className="fw-bold mb-1">Không tải được Gacha</h5>
            <p className="text-muted small mb-3">{loadError}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm fw-bold rounded-pill px-4"
              onClick={() => fetchInfo()}
            >
              Thử lại
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Wallet Strip + 2 nút mua vé */}
          <div className="card shadow-sm mb-3 border-0" style={{ background: 'linear-gradient(135deg, #eef2ff 0%, #fdf2f8 100%)', borderRadius: 16 }}>
            <div className="card-body py-2.5 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="badge bg-white text-dark border px-3 py-2 fs-6 shadow-sm">
                  🎫 <strong>{tickets}</strong> Vé Gacha
                </span>
                <span className="badge bg-white text-dark border px-3 py-2 fs-6 shadow-sm">
                  <Icon name="res_gem" size={18} className="me-1" /> <strong>{gems}</strong> Gem
                </span>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm fw-bold rounded-pill px-3 bg-white"
                  disabled={actionsDisabled || buying || pulling || gems < ticketPrice}
                  onClick={() => executeBuyTicket(1)}
                >
                  {buying ? 'Đang mua...' : `Mua 1 vé · ${ticketPrice} Gem`}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm fw-bold rounded-pill px-3"
                  disabled={actionsDisabled || buying || pulling || gems < multiPrice}
                  onClick={() => setConfirmAction({
                    type: 'buy10',
                    message: `Dùng ${multiPrice} Gem để mua ${multiCount} vé Gacha?`,
                  })}
                >
                  {buying ? 'Đang mua...' : `Mua ${multiCount} vé · ${multiPrice} Gem`}
                </button>
              </div>
            </div>
          </div>

          {/* Banner 3 tuần + Nhiệm vụ sự kiện 15 bài & Thẻ tặng pet */}
          {info?.banner && (
            <div className="card shadow-sm mb-3 border-0" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fce7f3 100%)', borderRadius: 16 }}>
              <div className="card-body py-2.5 px-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div>
                    <div className="fw-bold small">🎪 Banner 3 tuần: {info.banner.title}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>
                      Tiến độ sự kiện: <strong>{info.banner.newLessonsInBanner}/{info.banner.requiredLessons}</strong> bài học mới
                      {!info.banner.limitedSpeciesId && ' · (Đang chờ pet giới hạn mùa đầu)'}
                    </div>
                  </div>
                  <div className="d-flex gap-2">
                    {!info.banner.hasCowdi && (
                      <button
                        type="button"
                        className="btn btn-sm btn-warning fw-bold rounded-pill"
                        disabled={claimingBanner || !info.banner.canClaimCowdi}
                        onClick={() => handleClaimBanner('cowdi')}
                      >
                        {info.banner.canClaimCowdi ? '🐮 Nhận lại Cowdi' : `🐮 Cowdi (${info.banner.newLessonsInBanner}/15)`}
                      </button>
                    )}
                    {info.banner.limitedSpeciesId && !info.banner.claimedBanner && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary fw-bold rounded-pill"
                        disabled={claimingBanner || !info.banner.canClaimBanner}
                        onClick={() => handleClaimBanner('banner')}
                      >
                        {info.banner.canClaimBanner ? '🎁 Nhận Pet Banner' : `Sự kiện (${info.banner.newLessonsInBanner}/15)`}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {info?.giftCards?.heldCards?.length > 0 && (
            <div className="alert alert-warning d-flex align-items-center justify-content-between gap-2 py-2 px-3 mb-3 rounded-4">
              <div className="small">
                <Icon name="ui_gift" size={18} className="me-1" /> Bạn đang giữ <strong>{info.giftCards.heldCards.length} Thẻ tặng pet</strong> (còn {info.giftCards.remainingMonthlySends}/{info.giftCards.monthlyLimit} lượt gửi tháng này). Hết hạn 60 ngày tự đổi +10 <Icon name="res_gem" size={15} />.
              </div>
              <button type="button" className="btn btn-sm btn-dark rounded-pill text-nowrap" onClick={() => navigate('/friends')}>
                Tặng bạn →
              </button>
            </div>
          )}

          {/* Tabs */}
          <div className="btn-group w-100 mb-3" role="group">
            <button
              type="button"
              className={`btn btn-sm fw-bold ${tab === 'machine' ? 'btn-dark' : 'btn-outline-secondary'}`}
              onClick={() => setTab('machine')}
            >
              <Icon name="ui_gacha" size={18} className="me-1" /> Quay thưởng
            </button>
            <button
              type="button"
              className={`btn btn-sm fw-bold ${tab === 'rates' ? 'btn-dark' : 'btn-outline-secondary'}`}
              onClick={() => setTab('rates')}
            >
              📊 Tỉ lệ & Bể Pet
            </button>
            <button
              type="button"
              className={`btn btn-sm fw-bold ${tab === 'history' ? 'btn-dark' : 'btn-outline-secondary'}`}
              onClick={() => setTab('history')}
            >
              📜 Lịch sử ({info?.history?.length || 0})
            </button>
          </div>

          {tab === 'machine' ? (
            <div className="card shadow-sm border-0 text-center" style={{ borderRadius: 20 }}>
              <div className="card-body p-4">
                {lastOutcomes.length > 1 ? (
                  <div className="mb-3">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="fw-bold small">🎉 Kết quả Quay {lastOutcomes.length}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary rounded-pill py-0 px-2.5"
                        style={{ fontSize: 12 }}
                        onClick={() => setShowAllDetails((v) => !v)}
                      >
                        {showAllDetails ? 'Thu gọn' : 'Xem tất cả'}
                      </button>
                    </div>
                    <div className="gacha-multi-grid mb-2">
                      {lastOutcomes.map((o, idx) => {
                        const pet = o.rewardType === 'pet' ? PET_REGISTRY[o.rewardId] : null;
                        const color = TIER_COLOR[o.tier] || '#94a3b8';
                        const isTop = (TIER_RANK[o.tier] || 1) === highestMultiRank && highestMultiRank >= 3;
                        return (
                          <div
                            key={idx}
                            className={`rounded-3 p-2 bg-white position-relative d-flex flex-column align-items-center justify-content-center ${isTop ? 'gacha-top-card' : ''}`}
                            style={{ border: `2px solid ${color}`, minHeight: 108 }}
                          >
                            {o.pityForced && (
                              <span
                                className="badge position-absolute top-0 start-50 translate-middle-x"
                                style={{ fontSize: 9, backgroundColor: '#f59e0b', color: '#fff', marginTop: -8 }}
                              >
                                Bảo hiểm
                              </span>
                            )}
                            {pet ? (
                              <img
                                src={pet.evolutions?.[1]?.image || pet.evolutions?.[0]?.image}
                                alt={pet.name}
                                style={{ width: 44, height: 44, objectFit: 'contain' }}
                              />
                            ) : (
                              <div className="mb-1"><Icon name="gift" size={28} /></div>
                            )}
                            <div className="fw-bold text-truncate w-100 mt-1" style={{ fontSize: 11 }}>
                              {pet ? pet.name : o.label}
                            </div>
                            <span className="badge mt-1" style={{ fontSize: 9, backgroundColor: color }}>
                              {TIER_LABEL[o.tier] || o.tier}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {showAllDetails && (
                      <div className="text-start border rounded-3 p-2 bg-light small mt-2">
                        {lastOutcomes.map((o, idx) => {
                          const pet = o.rewardType === 'pet' ? PET_REGISTRY[o.rewardId] : null;
                          return (
                            <div key={idx} className="d-flex justify-content-between align-items-center py-1 border-bottom">
                              <div>
                                <span className="text-muted me-1">#{idx + 1}</span>
                                <span className="badge me-1" style={{ backgroundColor: TIER_COLOR[o.tier] || '#64748b' }}>
                                  {TIER_LABEL[o.tier] || o.tier}
                                </span>
                                <strong>{pet ? pet.name : o.label}</strong>
                                {o.isDuplicate && <span className="text-warning ms-1">(Trùng)</span>}
                              </div>
                              {o.pityForced && <span className="badge bg-warning text-dark">Bảo hiểm</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : singleOutcome ? (
                  <div className="p-3 rounded-4 mb-3 border position-relative" style={{ background: '#f8fafc' }}>
                    {singleOutcome.pityForced && (
                      <span className="badge bg-warning text-dark mb-2">🛡️ Bảo hiểm</span>
                    )}
                    {wonPet ? (
                      <>
                        <div className="small fw-bold text-uppercase mb-1" style={{ color: wonRarity?.color }}>
                          ✨ CHÚC MỪNG! TRÚNG PET {wonRarity?.label?.toUpperCase()} ✨
                        </div>
                        <img
                          src={wonPet.evolutions?.[1]?.image || wonPet.evolutions?.[0]?.image}
                          alt={wonPet.name}
                          style={{ width: 120, height: 120, objectFit: 'contain' }}
                        />
                        <h5 className="fw-bold mt-2 mb-0">{wonPet.name}</h5>
                        <div className="text-muted small">Đã thêm vào Bộ sưu tập ở cấp C1</div>
                      </>
                    ) : (
                      <>
                        <div className="mb-1"><Icon name="gift" size={48} /></div>
                        <h5 className="fw-bold mb-1">{singleOutcome.label}</h5>
                        <div className="text-muted small">
                          Bậc: <strong>{TIER_LABEL[singleOutcome.tier] || singleOutcome.tier}</strong>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="py-3 mb-2">
                    <div className="d-inline-flex align-items-center justify-content-center" aria-hidden="true">
                      <svg width="84" height="84" viewBox="0 0 84 84" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                          <linearGradient id="gachaEggGrad" x1="22" y1="12" x2="62" y2="74" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#FFF7ED" />
                            <stop offset="55%" stopColor="#FDE68A" />
                            <stop offset="100%" stopColor="#FBCFE8" />
                          </linearGradient>
                        </defs>
                        <ellipse cx="42" cy="76" rx="22" ry="4.5" fill="#CBD5E1" opacity="0.45" />
                        <path
                          d="M42 10C56 10 67 31 67 50C67 64 56 74 42 74C28 74 17 64 17 50C17 31 28 10 42 10Z"
                          fill="url(#gachaEggGrad)"
                          stroke="#3A3040"
                          strokeWidth="3.2"
                          strokeLinejoin="round"
                        />
                        <path d="M21 44C28 49 35 41 42 46C49 51 56 42 64 46" stroke="#A78BFA" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                        <circle cx="31" cy="27" r="4.5" fill="#FFFFFF" opacity="0.85" />
                        <circle cx="53" cy="34" r="3" fill="#F472B6" opacity="0.65" />
                        <circle cx="33" cy="58" r="3.5" fill="#60A5FA" opacity="0.55" />
                        <path d="M70 16L72 21L77 23L72 25L70 30L68 25L63 23L68 21L70 16Z" fill="#FBBF24" />
                        <path d="M13 24L14.5 27.5L18 29L14.5 30.5L13 34L11.5 30.5L8 29L11.5 27.5L13 24Z" fill="#A78BFA" />
                      </svg>
                    </div>
                    <h5 className="fw-bold mt-2">Sẵn sàng quay Gacha!</h5>
                    <p className="text-muted small mb-0">
                      Mỗi lượt tốn <strong>1 Vé Gacha</strong>. Pet trúng bắt đầu ở C1 và cần học cùng để tiến hoá.
                    </p>
                  </div>
                )}

                {/* 2 nút Quay 1 & Quay 10 */}
                <div className="row g-2 mb-3">
                  <div className="col-12 col-sm-6">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-lg w-100 py-2.5 fw-bold rounded-4"
                      disabled={actionsDisabled || pulling || buying || tickets < 1}
                      onClick={() => executePull(1)}
                    >
                      {pulling ? 'Đang quay...' : tickets >= 1 ? 'Quay 1 (1 🎫)' : `Cần 1 vé · đang có ${tickets}`}
                    </button>
                  </div>
                  <div className="col-12 col-sm-6">
                    <button
                      type="button"
                      className="btn btn-cowdi-primary btn-lg w-100 py-2.5 fw-bold rounded-4"
                      disabled={actionsDisabled || pulling || buying || tickets < multiCount}
                      onClick={() => setConfirmAction({
                        type: 'pull10',
                        message: `Dùng ${multiCount} vé để quay ${multiCount} lần?`,
                      })}
                    >
                      {pulling
                        ? 'Đang quay...'
                        : tickets >= multiCount
                          ? `Quay ${multiCount} (${multiCount} 🎫)`
                          : `Cần ${multiCount} vé · đang có ${tickets}`}
                    </button>
                  </div>
                </div>

                {/* Thanh bảo hiểm (Pity) */}
                <div className="text-start p-3 rounded-4 border bg-light">
                  <div className="mb-2">
                    <div className="d-flex justify-content-between small fw-semibold mb-1">
                      <span>🛡️ Bảo hiểm Giới hạn: <strong>{pity.sinceLimited}/{pity.limitedHard}</strong></span>
                      <span className="text-muted">chắc chắn trúng sau {remainLimited} lượt nữa</span>
                    </div>
                    <div className="progress" style={{ height: 8 }}>
                      <div
                        className="progress-bar"
                        style={{ width: `${limitedPct}%`, backgroundColor: '#f59e0b' }}
                        role="progressbar"
                        aria-valuenow={pity.sinceLimited}
                        aria-valuemin={0}
                        aria-valuemax={pity.limitedHard}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="d-flex justify-content-between small fw-semibold mb-1">
                      <span>✨ Sử thi trở lên: <strong>{pity.sinceEpic}/{pity.epicEvery}</strong></span>
                      <span className="text-muted">mỗi {pity.epicEvery} lượt</span>
                    </div>
                    <div className="progress" style={{ height: 6 }}>
                      <div
                        className="progress-bar"
                        style={{ width: `${epicPct}%`, backgroundColor: '#8b5cf6' }}
                        role="progressbar"
                        aria-valuenow={pity.sinceEpic}
                        aria-valuemin={0}
                        aria-valuemax={pity.epicEvery}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'rates' ? (
            <div className="card shadow-sm border-0" style={{ borderRadius: 16 }}>
              <div className="card-body">
                <h6 className="fw-bold mb-2">📊 Bảng công khai tỉ lệ cơ bản</h6>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {GACHA_CONFIG.STANDARD_RATES.map((r) => (
                    <span key={r.tier} className="badge px-2.5 py-1.5" style={{ backgroundColor: r.color }}>
                      {r.label}: {Math.round(r.rate * 100)}%
                    </span>
                  ))}
                </div>

                <div className="small text-muted mb-3">
                  • <strong>Thường (67%)</strong>: 250 Sữa · 4 Vé Đấu trường · 1 Khăn giữ lửa (nếu &lt; 2).<br />
                  • <strong>Hiếm (22%)</strong>: 3 Mảnh đá nguyên tố · Đồ trang trí chưa có · 600 Sữa.<br />
                  • <strong>Sử thi (8%)</strong> &amp; <strong>Giới hạn / Đặc biệt (3%)</strong>: Pet đủ 5/5 hình bên dưới (Sử thi trùng → <strong>+{GACHA_CONFIG.DUPLICATE_EPIC_GEM} Gem</strong>; Giới hạn trùng → <strong>Thẻ tặng pet</strong>).
                </div>

                <h6 className="fw-bold mb-2">🛡️ Luật Bảo hiểm (Pity)</h6>
                <div className="small text-muted mb-3 p-2.5 rounded-3 bg-light border">
                  • <strong>Giới hạn ở lượt {pity.limitedHard}:</strong> Nếu chưa ra bậc Giới hạn sau {pity.limitedHard - 1} lượt liên tiếp, lượt thứ {pity.limitedHard} chắc chắn ra bậc Giới hạn (reset cả 2 bộ đếm).<br />
                  • <strong>Sử thi trở lên mỗi {pity.epicEvery} lượt:</strong> Nếu chưa ra Sử thi trở lên sau {pity.epicEvery - 1} lượt, lượt thứ {pity.epicEvery} chắc chắn ra Sử thi hoặc Giới hạn theo tỉ lệ <strong>8:3</strong>.<br />
                  • Bộ đếm bảo hiểm <strong>giữ nguyên khi đổi banner</strong>. Lượt quay pet khởi đầu (thiệp mời) không tính vào bộ đếm.
                </div>

                {effRates && (
                  <>
                    <h6 className="fw-bold mb-2">📈 Tỉ lệ thực tế tính cả bảo hiểm</h6>
                    <div className="table-responsive mb-3">
                      <table className="table table-sm table-bordered small mb-1">
                        <thead className="table-light">
                          <tr>
                            <th>Bậc</th>
                            <th>Tỉ lệ cơ bản</th>
                            <th>Tỉ lệ thực tế (kèm bảo hiểm)</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>⚪ Thường</td>
                            <td>67%</td>
                            <td><strong>{formatPct(effRates.common)}</strong></td>
                          </tr>
                          <tr>
                            <td>🔵 Hiếm</td>
                            <td>22%</td>
                            <td><strong>{formatPct(effRates.rare)}</strong></td>
                          </tr>
                          <tr>
                            <td>🟣 Sử thi</td>
                            <td>8%</td>
                            <td><strong>{formatPct(effRates.epic)}</strong></td>
                          </tr>
                          <tr>
                            <td>🟡 Giới hạn</td>
                            <td>3%</td>
                            <td><strong>{formatPct(effRates.limited)}</strong></td>
                          </tr>
                          <tr className="table-warning">
                            <td><strong>Tổng Sử thi trở lên (Sử thi + Giới hạn)</strong></td>
                            <td>11%</td>
                            <td><strong>{formatPct(effRates.epicPlus)}</strong></td>
                          </tr>
                        </tbody>
                      </table>
                      <div className="text-muted" style={{ fontSize: 11 }}>
                        Đo từ mô phỏng {Number(effRates.sampleSize || 1000000).toLocaleString('vi-VN')} lượt với luật bảo hiểm 60 / 10.
                      </div>
                    </div>
                  </>
                )}

                <h6 className="fw-bold mb-2">🌟 Bể Pet Đặc biệt / Giới hạn (3%)</h6>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {readyLimitedPets.map((p) => (
                    <div key={p.id} className="border rounded-3 p-2 text-center bg-light" style={{ width: 92 }}>
                      <img src={p.evolutions?.[1]?.image || p.evolutions?.[0]?.image} alt={p.name} style={{ width: 48, height: 48, objectFit: 'contain' }} />
                      <div className="small fw-bold text-truncate mt-1">{p.name}</div>
                    </div>
                  ))}
                </div>

                <h6 className="fw-bold mb-2">🟣 Bể Pet Sử thi (8%)</h6>
                <div className="d-flex flex-wrap gap-2">
                  {readyEpicPets.map((p) => (
                    <div key={p.id} className="border rounded-3 p-2 text-center bg-light" style={{ width: 92 }}>
                      <img src={p.evolutions?.[1]?.image || p.evolutions?.[0]?.image} alt={p.name} style={{ width: 48, height: 48, objectFit: 'contain' }} />
                      <div className="small fw-bold text-truncate mt-1">{p.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="card shadow-sm border-0" style={{ borderRadius: 16 }}>
              <div className="card-body">
                <h6 className="fw-bold mb-2">📜 Lịch sử 100 lượt quay gần nhất</h6>
                {historyGroups.length === 0 ? (
                  <div className="text-muted small py-3 text-center">Chưa có lượt quay nào.</div>
                ) : (
                  <div style={{ maxHeight: 400, overflowY: 'auto' }} className="small">
                    {historyGroups.map((grp) => {
                      if (grp.type === 'batch') {
                        return (
                          <div key={grp.batchRef} className="border rounded-3 p-2 mb-2 bg-light">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <span className="fw-bold d-inline-flex align-items-center gap-1"><Icon name="ui_gacha" size={16} /> Quay {grp.items.length}</span>
                              <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                                {new Date(grp.createdAt).toLocaleDateString('vi-VN')}
                              </span>
                            </div>
                            {grp.items.map((h) => (
                              <div key={h.id} className="d-flex justify-content-between align-items-center py-1 border-top">
                                <div>
                                  <span className="badge me-1" style={{ backgroundColor: TIER_COLOR[h.tier] || '#64748b' }}>
                                    {TIER_LABEL[h.tier] || h.tier}
                                  </span>
                                  <strong>{formatHistoryReward(h)}</strong>
                                  {h.is_duplicate ? <span className="text-warning ms-1">(Trùng)</span> : null}
                                </div>
                                {h.pity_forced && <span className="badge bg-warning text-dark">Bảo hiểm</span>}
                              </div>
                            ))}
                          </div>
                        );
                      }
                      const h = grp.item;
                      return (
                        <div key={h.id} className="d-flex justify-content-between align-items-center py-1.5 border-bottom">
                          <div>
                            <span className="badge me-1" style={{ backgroundColor: TIER_COLOR[h.tier] || '#64748b' }}>
                              {TIER_LABEL[h.tier] || h.tier}
                            </span>
                            <strong>{formatHistoryReward(h)}</strong>
                            {h.is_duplicate ? <span className="text-warning ms-1">(Trùng)</span> : null}
                            {h.pity_forced && <span className="badge bg-warning text-dark ms-1">Bảo hiểm</span>}
                          </div>
                          <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                            {new Date(h.created_at).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Hộp xác nhận cho Quay 10 / Mua 10 */}
      {confirmAction && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: 'rgba(15, 23, 42, 0.5)', zIndex: 1050 }}
          role="dialog"
          aria-modal="true"
        >
          <div className="card shadow-lg border-0 p-3 mx-3" style={{ maxWidth: 360, width: '100%', borderRadius: 18 }}>
            <div className="card-body text-center">
              <h6 className="fw-bold mb-2">Xác nhận</h6>
              <p className="text-muted small mb-3">{confirmAction.message}</p>
              <div className="d-flex gap-2 justify-content-center">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm rounded-pill px-4"
                  onClick={() => setConfirmAction(null)}
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm fw-bold rounded-pill px-4"
                  onClick={() => {
                    const action = confirmAction;
                    setConfirmAction(null);
                    if (action.type === 'pull10') executePull(multiCount);
                    if (action.type === 'buy10') executeBuyTicket(multiCount);
                  }}
                >
                  Đồng ý
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

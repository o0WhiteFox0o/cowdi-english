import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/layout/Toast';
import { COSMETIC_RARITIES, resolveAuraConfig } from '../../../shared/cosmetics-data.js';
import { PET_REGISTRY } from '../../data/pets';
import PetPreview from '../../components/pet/PetPreview';
import Emoji from '../../components/Emoji';

const DEFAULT_AURA = {
  type: 'orbit',
  emoji: '✨',
  image: '',
  count: 6,
  radius: 0.62,
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  opacity: 0.85,
  speed: 1,
  layer: 'behind',
  glowColor: 'rgba(255, 215, 0, 0.45)',
};

const SIX_SAMPLE_SPECIES = ['cowdi', 'owlbert', 'draco', 'pingu', 'foxie', 'leafy'];

export default function AdminShopManager() {
  const { authFetch } = useAuth();
  const showToast = useToast();

  const [items, setItems] = useState([]);
  const [overrides, setOverrides] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [catFilter, setCatFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');

  // Drag reorder
  const [dragId, setDragId] = useState(null);

  // Editor state
  const [editing, setEditing] = useState(null); // null | { isNew, ...fields }
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Aura Calibrator state
  const [calSpecies, setCalSpecies] = useState('cowdi');
  const [calStage, setCalStage] = useState(0);
  const [showSixGrid, setShowSixGrid] = useState(false);
  const dragBoxRef = useRef(null);
  const draggingAuraRef = useRef(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [itemsRes, ovRes] = await Promise.all([
        authFetch('/api/admin/shop-items'),
        authFetch('/api/admin/aura-overrides'),
      ]);
      const itemsData = await itemsRes.json().catch(() => ({}));
      const ovData = await ovRes.json().catch(() => ({}));
      if (itemsRes.ok && Array.isArray(itemsData.items)) {
        setItems(itemsData.items);
      }
      if (ovRes.ok && Array.isArray(ovData.overrides)) {
        const map = {};
        for (const r of ovData.overrides) {
          map[`${r.cosmetic_id || '*'}:${r.species_id}:${Number(r.stage) || 0}`] = {
            offsetX: Number(r.offset_x) || 0,
            offsetY: Number(r.offset_y) || 0,
            scale: Number(r.scale) || 1,
          };
        }
        setOverrides(map);
      }
    } catch {
      showToast('Không thể tải danh mục cửa hàng.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (catFilter !== 'all' && it.category !== catFilter) return false;
      if (rarityFilter !== 'all' && it.rarity !== rarityFilter) return false;
      if (activeFilter === 'active' && !it.isActive) return false;
      if (activeFilter === 'hidden' && it.isActive) return false;
      return true;
    });
  }, [items, catFilter, rarityFilter, activeFilter]);

  const openNew = () => {
    const r = COSMETIC_RARITIES.common;
    setEditing({
      isNew: true,
      id: 'room_',
      category: 'room',
      name: '',
      rarity: 'common',
      currency: r.currency,
      price: r.price,
      theme: '',
      bgStyle: 'linear-gradient(135deg, #A5D6A7 0%, #66BB6A 100%)',
      imageUrl: '',
      emoji: '🖼️',
      description: '',
      note: '',
      unlockType: '',
      unlockValue: 0,
      isActive: true,
      aura: { ...DEFAULT_AURA },
    });
  };

  const openEdit = (it) => {
    setEditing({
      isNew: false,
      id: it.id,
      category: it.category,
      name: it.name || '',
      rarity: it.rarity || 'common',
      currency: it.currency || (it.priceGem > 0 ? 'gem' : 'milk'),
      price: it.price ?? (it.priceGem > 0 ? it.priceGem : (it.priceMilk || 0)),
      theme: it.theme || '',
      bgStyle: it.bgStyle || '',
      imageUrl: it.imageUrl || it.bgImage || '',
      emoji: it.emoji || '✨',
      description: it.description || '',
      note: it.note || '',
      unlockType: it.unlockCondition?.type || '',
      unlockValue: it.unlockCondition?.value || 0,
      isActive: it.isActive !== false,
      aura: { ...DEFAULT_AURA, ...(it.aura || {}), emoji: it.aura?.emoji || it.emoji || '✨' },
    });
  };

  const handleRarityChange = (newRarity) => {
    const cfg = COSMETIC_RARITIES[newRarity];
    setEditing((prev) => ({
      ...prev,
      rarity: newRarity,
      currency: cfg?.currency || prev.currency,
      price: cfg?.price ?? prev.price,
    }));
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await authFetch('/api/admin/shop-items/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        setEditing((prev) => ({ ...prev, imageUrl: data.url }));
        showToast('Đã upload ảnh thành công!', 'success');
      } else {
        showToast(data.error || 'Upload ảnh thất bại.', 'danger');
      }
    } catch {
      showToast('Lỗi upload ảnh.', 'danger');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveItem = async (e) => {
    e?.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        id: editing.id.trim(),
        category: editing.category,
        name: editing.name.trim(),
        rarity: editing.rarity,
        currency: editing.currency,
        price: Number(editing.price) || 0,
        theme: editing.theme.trim() || null,
        bgStyle: editing.bgStyle || null,
        imageUrl: editing.imageUrl.trim() || null,
        emoji: editing.emoji.trim() || null,
        description: editing.description || null,
        note: editing.note || null,
        isActive: editing.isActive,
        unlockCondition: editing.unlockType ? { type: editing.unlockType, value: Number(editing.unlockValue) || 0 } : null,
        aura: editing.category === 'effect' ? editing.aura : null,
      };
      const url = editing.isNew ? '/api/admin/shop-items' : `/api/admin/shop-items/${encodeURIComponent(editing.id)}`;
      const method = editing.isNew ? 'POST' : 'PUT';
      const res = await authFetch(url, { method, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Không thể lưu vật phẩm.', 'danger');
        return;
      }
      showToast(editing.isNew ? 'Đã thêm vật phẩm mới!' : 'Đã cập nhật vật phẩm!', 'success');
      setEditing(null);
      loadAll();
    } catch {
      showToast('Lỗi kết nối khi lưu vật phẩm.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (it) => {
    try {
      const res = await authFetch(`/api/admin/shop-items/${encodeURIComponent(it.id)}/active`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !it.isActive }),
      });
      if (res.ok) {
        setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, isActive: !it.isActive } : x)));
        showToast(!it.isActive ? `Đã hiện ${it.name}` : `Đã ẩn ${it.name}`, 'info');
      }
    } catch {
      showToast('Không thể đổi trạng thái.', 'danger');
    }
  };

  const handleDelete = async (it) => {
    if (!window.confirm(`Xoá vĩnh viễn "${it.name}" (${it.id})?`)) return;
    try {
      const res = await authFetch(`/api/admin/shop-items/${encodeURIComponent(it.id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Không thể xoá vật phẩm.', 'danger');
        return;
      }
      showToast('Đã xoá vật phẩm.', 'success');
      setItems((prev) => prev.filter((x) => x.id !== it.id));
    } catch {
      showToast('Lỗi khi xoá vật phẩm.', 'danger');
    }
  };

  const handleDropReorder = async (targetId) => {
    if (!dragId || dragId === targetId) return;
    const fromIdx = items.findIndex((i) => i.id === dragId);
    const toIdx = items.findIndex((i) => i.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setItems(next);
    setDragId(null);
    try {
      await authFetch('/api/admin/shop-items/reorder', {
        method: 'PUT',
        body: JSON.stringify({ orderedIds: next.map((x) => x.id) }),
      });
    } catch {
      showToast('Lỗi lưu thứ tự.', 'warning');
    }
  };

  // Drag on PetPreview to adjust offsetX / offsetY
  const handleAuraPointerMove = (e) => {
    if (!draggingAuraRef.current || !dragBoxRef.current || !editing) return;
    const rect = dragBoxRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) - 0.5;
    const relY = ((e.clientY - rect.top) / rect.height) - 0.5;
    const clampedX = Math.max(-0.45, Math.min(0.45, Math.round(relX * 100) / 100));
    const clampedY = Math.max(-0.45, Math.min(0.45, Math.round(relY * 100) / 100));
    setEditing((prev) => ({
      ...prev,
      aura: { ...prev.aura, offsetX: clampedX, offsetY: clampedY },
    }));
  };

  const handleSaveSpeciesOverride = async () => {
    if (!editing) return;
    try {
      const res = await authFetch('/api/admin/aura-overrides', {
        method: 'PUT',
        body: JSON.stringify({
          cosmeticId: editing.isNew ? null : editing.id,
          speciesId: calSpecies,
          stage: calStage,
          offsetX: editing.aura.offsetX,
          offsetY: editing.aura.offsetY,
          scale: editing.aura.scale,
        }),
      });
      if (res.ok) {
        showToast(`Đã lưu căn riêng cho ${PET_REGISTRY[calSpecies]?.name || calSpecies} C${calStage + 1}!`, 'success');
        loadAll();
      } else {
        showToast('Không thể lưu override loài.', 'danger');
      }
    } catch {
      showToast('Lỗi lưu override loài.', 'danger');
    }
  };

  const speciesList = Object.values(PET_REGISTRY);
  const calPreviewPet = {
    speciesId: calSpecies,
    evolution: calStage,
    skills: {},
    cosmetics: editing?.category === 'room'
      ? { room: editing.id }
      : { effect: editing?.id },
  };

  return (
    <div className="admin-shop-manager">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3 className="fw-bold mb-0">🏪 Quản lý Vật phẩm Cửa hàng (DB)</h3>
          <p className="text-muted small mb-0">
            Thêm, sửa, ẩn/hiện, kéo thả sắp xếp và căn chỉnh hào quang trực tiếp trên Pet thật.
          </p>
        </div>
        <button type="button" className="btn btn-cowdi-primary fw-bold" onClick={openNew}>
          + Thêm vật phẩm
        </button>
      </div>

      {/* Bộ lọc */}
      <div className="card border-0 shadow-sm p-3 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-6 col-md-3">
            <select className="form-select form-select-sm" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="all">Tất cả loại</option>
              <option value="room">Nền (room)</option>
              <option value="effect">Hào quang (effect)</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select className="form-select form-select-sm" value={rarityFilter} onChange={(e) => setRarityFilter(e.target.value)}>
              <option value="all">Tất cả độ hiếm</option>
              {Object.values(COSMETIC_RARITIES).map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select className="form-select form-select-sm" value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)}>
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang bán</option>
              <option value="hidden">Đang ẩn</option>
            </select>
          </div>
          <div className="col-6 col-md-3 text-end text-muted small">
            Hiển thị {filteredItems.length} / {items.length} vật phẩm (kéo dòng để đổi thứ tự)
          </div>
        </div>
      </div>

      {/* Form Thêm / Sửa & Trình căn hào quang */}
      {editing && (
        <div className="card border-primary shadow-sm p-3 mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
            <h5 className="fw-bold mb-0">
              {editing.isNew ? '✨ Thêm vật phẩm mới' : `✏️ Chỉnh sửa: ${editing.name} (${editing.id})`}
            </h5>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(null)}>Đóng</button>
          </div>

          <form onSubmit={handleSaveItem}>
            <div className="row g-3">
              <div className="col-lg-7">
                <div className="row g-2">
                  <div className="col-md-5">
                    <label className="form-label small fw-bold">Mã ID (room_* / effect_*)</label>
                    <input
                      className="form-control form-control-sm"
                      value={editing.id}
                      disabled={!editing.isNew}
                      onChange={(e) => setEditing((p) => ({ ...p, id: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Tên hiển thị</label>
                    <input
                      className="form-control form-control-sm"
                      value={editing.name}
                      onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-bold">Loại</label>
                    <select
                      className="form-select form-select-sm"
                      value={editing.category}
                      onChange={(e) => setEditing((p) => ({ ...p, category: e.target.value }))}
                    >
                      <option value="room">Nền (room)</option>
                      <option value="effect">Hào quang (effect)</option>
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Độ hiếm (tự điền D14)</label>
                    <select
                      className="form-select form-select-sm"
                      value={editing.rarity}
                      onChange={(e) => handleRarityChange(e.target.value)}
                    >
                      {Object.values(COSMETIC_RARITIES).map((r) => (
                        <option key={r.id} value={r.id}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Tiền tệ</label>
                    <select
                      className="form-select form-select-sm"
                      value={editing.currency}
                      onChange={(e) => setEditing((p) => ({ ...p, currency: e.target.value }))}
                    >
                      <option value="milk">Sữa (milk)</option>
                      <option value="gem">Gem (gem)</option>
                      <option value="free">Miễn phí / Mốc học</option>
                      <option value="season">Thẻ mùa (season)</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-bold">Giá</label>
                    <input
                      type="number"
                      min={0}
                      className="form-control form-control-sm"
                      value={editing.price}
                      onChange={(e) => setEditing((p) => ({ ...p, price: e.target.value }))}
                    />
                  </div>

                  <div className="col-md-3">
                    <label className="form-label small fw-bold">Emoji</label>
                    <input
                      className="form-control form-control-sm"
                      value={editing.emoji}
                      onChange={(e) => setEditing((p) => ({ ...p, emoji: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-bold">Theme (combo)</label>
                    <input
                      className="form-control form-control-sm"
                      value={editing.theme}
                      onChange={(e) => setEditing((p) => ({ ...p, theme: e.target.value }))}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold">Ảnh nền / hạt (URL hoặc Upload)</label>
                    <div className="input-group input-group-sm">
                      <input
                        className="form-control"
                        value={editing.imageUrl}
                        onChange={(e) => setEditing((p) => ({ ...p, imageUrl: e.target.value }))}
                        placeholder="/storage/cosmetics/..."
                      />
                      <label className="btn btn-outline-secondary mb-0">
                        {uploading ? '...' : 'Upload'}
                        <input type="file" accept="image/*" hidden onChange={handleUploadImage} />
                      </label>
                    </div>
                  </div>

                  {editing.category === 'room' && (
                    <div className="col-12">
                      <label className="form-label small fw-bold">CSS Gradient Fallback (`bgStyle`)</label>
                      <input
                        className="form-control form-control-sm"
                        value={editing.bgStyle}
                        onChange={(e) => setEditing((p) => ({ ...p, bgStyle: e.target.value }))}
                      />
                    </div>
                  )}

                  {/* Cấu hình hào quang */}
                  {editing.category === 'effect' && (
                    <div className="col-12 mt-2 p-2 bg-light rounded border">
                      <div className="fw-bold small mb-2">✨ Cấu hình Hào quang &amp; Thanh trượt</div>
                      <div className="row g-2">
                        <div className="col-4">
                          <label className="form-label small mb-0">Kiểu</label>
                          <select
                            className="form-select form-select-sm"
                            value={editing.aura.type}
                            onChange={(e) => setEditing((p) => ({ ...p, aura: { ...p.aura, type: e.target.value } }))}
                          >
                            <option value="orbit">orbit</option>
                            <option value="ring">ring</option>
                            <option value="rise">rise</option>
                            <option value="fall">fall</option>
                            <option value="glow">glow</option>
                          </select>
                        </div>
                        <div className="col-4">
                          <label className="form-label small mb-0">Lớp</label>
                          <select
                            className="form-select form-select-sm"
                            value={editing.aura.layer}
                            onChange={(e) => setEditing((p) => ({ ...p, aura: { ...p.aura, layer: e.target.value } }))}
                          >
                            <option value="behind">behind (sau pet)</option>
                            <option value="both">both (sau + trước)</option>
                          </select>
                        </div>
                        <div className="col-4">
                          <label className="form-label small mb-0">Màu sáng</label>
                          <input
                            className="form-control form-control-sm"
                            value={editing.aura.glowColor}
                            onChange={(e) => setEditing((p) => ({ ...p, aura: { ...p.aura, glowColor: e.target.value } }))}
                          />
                        </div>

                        {[
                          { key: 'scale', label: 'Scale', min: 0.5, max: 1.8, step: 0.05 },
                          { key: 'radius', label: 'Radius', min: 0.3, max: 1.0, step: 0.02 },
                          { key: 'count', label: 'Count', min: 1, max: 12, step: 1 },
                          { key: 'speed', label: 'Speed', min: 0.3, max: 2.5, step: 0.05 },
                          { key: 'opacity', label: 'Opacity', min: 0.2, max: 1.0, step: 0.05 },
                        ].map((s) => (
                          <div className="col-6 col-md-4" key={s.key}>
                            <label className="form-label small mb-0">
                              {s.label}: <strong>{editing.aura[s.key]}</strong>
                            </label>
                            <input
                              type="range"
                              className="form-range"
                              min={s.min}
                              max={s.max}
                              step={s.step}
                              value={editing.aura[s.key]}
                              onChange={(e) => setEditing((p) => ({
                                ...p,
                                aura: { ...p.aura, [s.key]: Number(e.target.value) },
                              }))}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="d-flex flex-wrap gap-2 mt-3">
                  <button type="submit" className="btn btn-cowdi-primary fw-bold" disabled={saving}>
                    {saving ? 'Đang lưu...' : '💾 Lưu cho mọi pet'}
                  </button>
                  {editing.category === 'effect' && (
                    <button type="button" className="btn btn-outline-primary fw-bold" onClick={handleSaveSpeciesOverride}>
                      🐾 Lưu riêng cho loài này
                    </button>
                  )}
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowSixGrid((v) => !v)}>
                    {showSixGrid ? 'Ẩn lưới 6 pet' : '👀 Xem trên 6 pet'}
                  </button>
                </div>
              </div>

              {/* Khung xem trước trực tiếp (có kéo thả offsetX/offsetY) */}
              <div className="col-lg-5">
                <div className="d-flex gap-2 mb-2">
                  <select className="form-select form-select-sm" value={calSpecies} onChange={(e) => setCalSpecies(e.target.value)}>
                    {speciesList.map((sp) => (
                      <option key={sp.id} value={sp.id}>{sp.name} ({sp.id})</option>
                    ))}
                  </select>
                  <select className="form-select form-select-sm w-auto" value={calStage} onChange={(e) => setCalStage(Number(e.target.value))}>
                    {[0, 1, 2, 3, 4].map((st) => (
                      <option key={st} value={st}>C{st + 1}</option>
                    ))}
                  </select>
                </div>

                <div
                  ref={dragBoxRef}
                  style={{ cursor: editing.category === 'effect' ? 'grab' : 'default', userSelect: 'none' }}
                  onPointerDown={(e) => {
                    if (editing.category !== 'effect') return;
                    draggingAuraRef.current = true;
                    handleAuraPointerMove(e);
                  }}
                  onPointerMove={handleAuraPointerMove}
                  onPointerUp={() => { draggingAuraRef.current = false; }}
                  onPointerLeave={() => { draggingAuraRef.current = false; }}
                >
                  <PetPreview
                    pet={calPreviewPet}
                    previewItem={{
                      ...editing,
                      bgImage: editing.imageUrl,
                      aura: editing.aura,
                    }}
                    previewType={editing.category}
                    auraOverrides={overrides}
                    auraConfigOverride={editing.category === 'effect' ? editing.aura : null}
                    height={230}
                  />
                </div>
                {editing.category === 'effect' && (
                  <div className="text-muted small text-center mt-1">
                    Kéo thả trực tiếp trên khung để chỉnh tâm: <code>offsetX={editing.aura.offsetX}</code>, <code>offsetY={editing.aura.offsetY}</code>
                  </div>
                )}
              </div>
            </div>

            {showSixGrid && (
              <div className="row g-2 mt-3 pt-3 border-top">
                {SIX_SAMPLE_SPECIES.map((spId) => (
                  <div className="col-6 col-md-4 col-lg-2" key={spId}>
                    <PetPreview
                      pet={{ speciesId: spId, evolution: calStage, skills: {}, cosmetics: {} }}
                      previewItem={{ ...editing, bgImage: editing.imageUrl, aura: editing.aura }}
                      previewType={editing.category}
                      auraOverrides={overrides}
                      auraConfigOverride={editing.category === 'effect' ? resolveAuraConfig({ ...editing, aura: editing.aura }, spId, calStage, overrides) : null}
                      height={140}
                    />
                    <div className="text-center small fw-bold mt-1">{PET_REGISTRY[spId]?.name || spId}</div>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* Bảng danh sách vật phẩm */}
      {loading ? (
        <div className="text-center py-4"><div className="spinner-border text-primary" /></div>
      ) : (
        <div className="table-responsive bg-white rounded shadow-sm border">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Vật phẩm</th>
                <th>Loại</th>
                <th>Độ hiếm</th>
                <th>Giá</th>
                <th>Sở hữu</th>
                <th>Bán</th>
                <th className="text-end">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((it, idx) => {
                const rCfg = COSMETIC_RARITIES[it.rarity] || COSMETIC_RARITIES.common;
                return (
                  <tr
                    key={it.id}
                    draggable
                    onDragStart={() => setDragId(it.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropReorder(it.id)}
                    style={{ cursor: 'grab', opacity: it.isActive ? 1 : 0.55 }}
                  >
                    <td className="text-muted">{idx + 1}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {it.category === 'room' ? (
                          <span
                            className="rounded border d-inline-block flex-shrink-0"
                            style={{
                              width: 36,
                              height: 27,
                              background: it.bgImage ? `url('${it.bgImage}') center/cover` : (it.bgStyle || '#eee'),
                            }}
                          />
                        ) : (
                          <Emoji e={it.emoji || '✨'} size={22} />
                        )}
                        <div>
                          <div className="fw-bold">{it.name}</div>
                          <div className="text-muted" style={{ fontSize: '0.72rem' }}>{it.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>{it.category === 'room' ? 'Nền' : 'Hào quang'}</td>
                    <td>
                      <span className="badge rounded-pill" style={{ backgroundColor: rCfg.bg, color: rCfg.color }}>
                        {rCfg.label}
                      </span>
                    </td>
                    <td className="fw-bold">
                      {(() => {
                        const effCurr = it.currency || (it.rarity === 'achievement' ? 'free' : it.rarity === 'season' ? 'season' : (it.priceGem > 0 ? 'gem' : 'milk'));
                        const effPrice = it.price ?? (effCurr === 'gem' ? it.priceGem : it.priceMilk) ?? 0;
                        if (effCurr === 'free') return 'Mốc học';
                        if (effCurr === 'season') return 'Mùa';
                        return `${effPrice} ${effCurr === 'gem' ? '💎' : '🥛'}`;
                      })()}
                    </td>
                    <td>{it.ownedCount || 0}</td>
                    <td>
                      <div className="form-check form-switch m-0">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          checked={Boolean(it.isActive)}
                          onChange={() => handleToggleActive(it)}
                        />
                      </div>
                    </td>
                    <td className="text-end">
                      <button type="button" className="btn btn-xs btn-outline-primary me-1" onClick={() => openEdit(it)}>
                        Sửa
                      </button>
                      {(it.ownedCount || 0) === 0 && (
                        <button type="button" className="btn btn-xs btn-outline-danger" onClick={() => handleDelete(it)}>
                          Xoá
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

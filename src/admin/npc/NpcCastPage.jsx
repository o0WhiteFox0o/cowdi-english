import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/layout/Toast';
import { resolveImage } from '../../utils/imageOverrides';
import { refreshCast } from '../../utils/npcCast';
import { HUMAN_CAST, fillCast, buildEntry } from '../../../shared/human-cast';

/**
 * /admin/npc — Quản lý dàn nhân vật NPC (STD-STORY-VOICE v1.1 §4).
 * Đổi tên / xưng hô / người đóng vai; kịch bản dùng token {mã} nên tự đổi theo, không cần sửa code.
 * Ảnh nhân vật quản lý ở /admin/images (nhóm "NPC", khoá story:npc_<mã>).
 */

const EMPTY = { id: '', titleVi: '', nameVi: '', titleEn: '', nameEn: '', roleVi: '', memberVi: '', isActive: true };
const PREVIEW = '{X} vừa tới. {X.title} mới đến, chẳng ai dám chào {X.title} trước. Mình chào nhé? · Good morning, {X.en}!';

function previewWith(draft) {
  // Dàn nhân vật tạm có bản nháp, không đụng HUMAN_CAST đang dùng.
  const id = draft.id || 'x';
  const cast = { ...HUMAN_CAST, [id]: buildEntry(id, draft) };
  return fillCast(PREVIEW.replaceAll('X', id), cast);
}

export default function NpcCastPage() {
  const { authFetch } = useAuth();
  const toast = useToast();
  const [cast, setCast] = useState([]);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await authFetch('/api/admin/npc-cast');
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Lỗi tải');
      setCast(data.cast || []);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const r = await authFetch(`/api/admin/npc-cast/${encodeURIComponent(draft.id)}`, { method: 'PUT', body: JSON.stringify(draft) });
    const data = await r.json();
    if (!r.ok) return toast(data.error || 'Lỗi lưu', 'error');
    setCast(data.cast || []);
    setDraft(null);
    await refreshCast();
    toast('Đã lưu. Người học thấy tên mới sau tối đa 5 phút.', 'success');
  };

  const reset = async (c) => {
    const msg = c.isBase ? `Trả "${c.id}" về mặc định?` : `Xoá vai "${c.id}"?`;
    if (!window.confirm(msg)) return;
    const r = await authFetch(`/api/admin/npc-cast/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
    const data = await r.json();
    if (!r.ok) return toast(data.error || 'Lỗi', 'error');
    setCast(data.cast || []);
    await refreshCast();
  };

  const preview = useMemo(() => (draft?.id && draft?.nameVi ? previewWith(draft) : ''), [draft]);
  const field = (k, label, props = {}) => (
    <div className="col-6 col-md-4">
      <label className="form-label small fw-semibold mb-1">{label}</label>
      <input className="form-control form-control-sm" value={draft[k] ?? ''} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} {...props} />
    </div>
  );

  return (
    <div className="container py-3" style={{ maxWidth: 980 }}>
      <div className="d-flex align-items-center gap-2 mb-2">
        <Link to="/admin" className="btn btn-sm btn-outline-secondary">← Quản trị</Link>
        <h1 className="h5 fw-bold mb-0">🧑‍🏫 Nhân vật NPC</h1>
        <button className="btn btn-sm btn-primary ms-auto" onClick={() => setDraft({ ...EMPTY })}>+ Thêm vai</button>
      </div>
      <p className="small text-muted">
        Kịch bản viết bằng token: <code>{'{tom}'}</code> = xưng hô + tên, <code>{'{tom.title}'}</code> = xưng hô,
        <code>{' {tom.name}'}</code> = tên, <code>{'{tom.en}'}</code> = tên tiếng Anh. Sửa ở đây là mọi câu đổi theo.
        Ảnh nhân vật: <Link to="/admin/images">Kho ảnh → NPC</Link>.
      </p>
      {error && <div className="alert alert-warning py-2 small">{error}</div>}
      {loading ? <div className="text-muted small">Đang tải…</div> : (
        <div className="table-responsive">
          <table className="table table-sm align-middle">
            <thead><tr className="small text-muted"><th></th><th>Mã vai</th><th>Hiển thị</th><th>Tiếng Anh</th><th>Vai trong truyện</th><th>Người đóng</th><th></th></tr></thead>
            <tbody>
              {cast.map((c) => (
                <tr key={c.id}>
                  <td><img src={resolveImage(`story:npc_${c.id}`, `/image/npc/${c.id}.webp`)} alt="" width={36} height={36} className="rounded-circle object-fit-cover bg-light" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /></td>
                  <td><code>{c.id}</code>{!c.isBase && <span className="badge bg-info-subtle text-info ms-1">mới</span>}</td>
                  <td className="fw-semibold">{[c.titleVi, c.nameVi].filter(Boolean).join(' ')}</td>
                  <td>{[c.titleEn, c.nameEn].filter(Boolean).join(' ')}</td>
                  <td className="small text-muted">{c.roleVi}</td>
                  <td className="small">{c.memberVi || '—'}</td>
                  <td className="text-nowrap">
                    <button className="btn btn-sm btn-outline-primary me-1" onClick={() => setDraft({ ...c })}>Sửa</button>
                    {c.overridden && <button className="btn btn-sm btn-outline-secondary" onClick={() => reset(c)}>{c.isBase ? 'Mặc định' : 'Xoá'}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {draft && (
        <div className="card shadow-sm mt-3">
          <div className="card-body">
            <div className="row g-2">
              {field('id', 'Mã vai (cố định)', { disabled: draft.isBase !== undefined, placeholder: 'vd co_hoa' })}
              {field('titleVi', 'Xưng hô', { placeholder: 'thầy, cô, anh, chị…' })}
              {field('nameVi', 'Tên tiếng Việt')}
              {field('titleEn', 'Danh xưng tiếng Anh', { placeholder: 'Mr., Ms.' })}
              {field('nameEn', 'Tên tiếng Anh', { placeholder: 'không dấu' })}
              {field('memberVi', 'Thành viên nhóm đóng vai')}
              <div className="col-12">
                <label className="form-label small fw-semibold mb-1">Vai trong truyện</label>
                <input className="form-control form-control-sm" value={draft.roleVi ?? ''} onChange={(e) => setDraft({ ...draft, roleVi: e.target.value })} />
              </div>
            </div>
            {preview && <div className="alert alert-light border small mt-2 mb-2"><b>Xem thử:</b> {preview}</div>}
            <div className="d-flex gap-2 mt-2">
              <button className="btn btn-sm btn-success" onClick={save} disabled={!draft.id || !draft.nameVi}>Lưu</button>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setDraft(null)}>Huỷ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

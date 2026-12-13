import React, { useEffect, useState } from 'react';
import { COWDI_WEB_URLS, DEFAULT_SETTINGS, MSG_TYPES } from '../shared/constants.js';
import { ICON_PATHS } from '../shared/icons.js';
import { buildSavedDetail, cleanDomain } from '../shared/storage.js';

function SvgIcon({ name, size = 14 }) {
  const paths = ICON_PATHS[name] || [];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, verticalAlign: 'middle' }}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** Tháng hiện tại YYYY-MM (giờ máy) để mở thẳng trang tháng trong Sổ tay từ. */
function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function PopupApp() {
  const [activeTab, setActiveTab] = useState('lookup');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [savedWords, setSavedWords] = useState([]);
  const [recent, setRecent] = useState([]);
  const [auth, setAuth] = useState({ loggedIn: false, user: null });
  const [currentDomain, setCurrentDomain] = useState('');
  const [isDomainDisabled, setIsDomainDisabled] = useState(false);

  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState('auto:vi');
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [result, setResult] = useState(null);
  const [filterText, setFilterText] = useState('');

  async function refreshState() {
    let tabUrl = '';
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url && /^https?:\/\//i.test(tab.url)) {
        tabUrl = tab.url;
      }
    } catch {
      // ignore
    }

    const res = await chrome.runtime.sendMessage({
      type: MSG_TYPES.GET_STATE,
      url: tabUrl,
    });

    if (res?.ok) {
      setSettings(res.settings || DEFAULT_SETTINGS);
      setSavedWords(res.savedWords || []);
      setRecent(res.recent || []);
      setAuth(res.auth || { loggedIn: false, user: null });
      setCurrentDomain(res.currentDomain || cleanDomain(tabUrl));
      setIsDomainDisabled(Boolean(res.isDomainDisabled));
    }
  }

  useEffect(() => {
    refreshState();
  }, []);

  function speakText(text, rate = 0.95, audioUrl = '') {
    if (audioUrl && rate >= 0.9 && typeof Audio !== 'undefined') {
      const audio = new Audio(audioUrl);
      audio.play().catch(() => {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = settings.voiceAccent || 'en-US';
        utter.rate = rate;
        window.speechSynthesis.speak(utter);
      });
      return;
    }
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = settings.voiceAccent || 'en-US';
    utter.rate = rate;
    window.speechSynthesis.speak(utter);
  }

  async function handleLookup(customText) {
    const targetText = typeof customText === 'string' ? customText : query;
    if (!targetText.trim()) return;
    if (typeof customText === 'string') setQuery(customText);

    const [sl, tl] = direction.split(':');
    setLoading(true);
    setLookupError('');
    try {
      const res = await chrome.runtime.sendMessage({
        type: MSG_TYPES.LOOKUP_TEXT,
        text: targetText,
        sl,
        tl,
      });
      if (res?.ok) {
        setResult(res.result);
        refreshState();
      } else {
        setResult(null);
        setLookupError(res?.error || 'Không thể dịch văn bản này.');
      }
    } catch {
      setLookupError('Lỗi kết nối tới tiến trình nền.');
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleSaveResult() {
    if (!result) return;
    const primaryPos = result.definitions?.[0]?.pos || '';
    const primaryMeaning = result.cowdi?.meaningVi || result.translatedText;

    const reply = await chrome.runtime.sendMessage({
      type: MSG_TYPES.TOGGLE_SAVE_WORD,
      payload: {
        wordId: result.lemma || result.q,
        word: result.cowdi?.word || result.lemma || result.q,
        phonetic: result.phonetic || '',
        pos: primaryPos,
        meaningVi: primaryMeaning,
        contextSentence: result.cowdi?.example || result.definitions?.[0]?.example || '',
        detail: buildSavedDetail(result),
        sourceDomain: 'cowdi-popup',
        sourceTitle: 'Cowdi Dict Popup',
      },
    });
    if (reply?.ok) {
      setResult((prev) => (prev ? { ...prev, saved: Boolean(reply.saved) } : prev));
      refreshState();
    }
  }

  async function handleDeleteSaved(wordId) {
    await chrome.runtime.sendMessage({
      type: MSG_TYPES.DELETE_SAVED_WORD,
      wordId,
    });
    refreshState();
  }

  async function handlePatchSetting(patch) {
    const res = await chrome.runtime.sendMessage({
      type: MSG_TYPES.UPDATE_SETTINGS,
      patch,
    });
    if (res?.ok) {
      setSettings(res.settings);
    }
  }

  async function handleToggleCurrentDomain() {
    if (!currentDomain) return;
    const res = await chrome.runtime.sendMessage({
      type: MSG_TYPES.TOGGLE_DOMAIN,
      domain: currentDomain,
    });
    if (res?.ok) {
      setSettings(res.settings);
      setIsDomainDisabled(Boolean(res.isDomainDisabled));
    }
  }

  function getWebUrl(pathWithQuery) {
    const base = String(auth?.webOrigin || 'https://cowdi.net').replace(/\/+$/, '');
    return `${base}${pathWithQuery}`;
  }

  function openExternalUrl(url) {
    chrome.tabs.create({ url });
  }

  const filteredSaved = filterText.trim()
    ? savedWords.filter((item) => {
        const kw = filterText.trim().toLowerCase();
        return (
          item.word.toLowerCase().includes(kw) ||
          item.meaningVi.toLowerCase().includes(kw)
        );
      })
    : savedWords;

  return (
    <div className="pp-shell">
      <header className="pp-header">
        <div className="pp-brand">
          <img src="../icons/icon-48.png" alt="Cowdi" />
          <span>Cowdi Dict</span>
        </div>
        {auth.loggedIn ? (
          <button
            type="button"
            className="pp-auth-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            title={auth.lastSyncAt ? 'Đã đồng bộ với tài khoản Cowdi' : 'Đang kết nối Cowdi'}
            onClick={() => openExternalUrl(getWebUrl('/notebook?utm_source=cowdi_dict'))}
          >
            <SvgIcon name="user" size={12} />
            <span>{auth.user?.displayName || 'Học viên Cowdi'}</span>
          </button>
        ) : (
          <button
            type="button"
            className="pp-auth-btn"
            onClick={() => openExternalUrl(getWebUrl('/?login=1&utm_source=cowdi_dict'))}
          >
            Đăng nhập Cowdi
          </button>
        )}
      </header>

      <nav className="pp-tabs">
        <button
          type="button"
          className={`pp-tab${activeTab === 'lookup' ? ' is-active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
          onClick={() => setActiveTab('lookup')}
        >
          <SvgIcon name="search" size={13} />
          <span>Tra nhanh</span>
        </button>
        <button
          type="button"
          className={`pp-tab${activeTab === 'saved' ? ' is-active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
          onClick={() => setActiveTab('saved')}
        >
          <SvgIcon name="bookmark" size={13} />
          <span>Sổ từ ({savedWords.length})</span>
        </button>
        <button
          type="button"
          className={`pp-tab${activeTab === 'settings' ? ' is-active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
          onClick={() => setActiveTab('settings')}
        >
          <SvgIcon name="settings" size={13} />
          <span>Cài đặt</span>
        </button>
      </nav>

      <main className="pp-content">
        {activeTab === 'lookup' && (
          <>
            <div className="pp-search-box">
              <textarea
                className="pp-textarea"
                rows={3}
                placeholder="Nhập từ vựng hoặc đoạn văn cần dịch (Ctrl + Enter)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleLookup();
                  }
                }}
              />
              <div className="pp-search-bar">
                <select
                  className="pp-select"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                >
                  <option value="auto:vi">Tự phát hiện → Tiếng Việt</option>
                  <option value="vi:en">Tiếng Việt → Tiếng Anh</option>
                </select>
                <button
                  type="button"
                  className="pp-primary-btn"
                  disabled={loading || !query.trim()}
                  onClick={() => handleLookup()}
                >
                  {loading ? 'Đang dịch...' : 'Dịch ngay'}
                </button>
              </div>
            </div>

            {lookupError && (
              <div className="pp-result-card" style={{ borderColor: '#fecaca', color: '#dc2626' }}>
                {lookupError}
              </div>
            )}

            {result && (
              <div className="pp-result-card">
                <div className="pp-result-top">
                  <div>
                    <span className="pp-result-word">{result.cowdi?.word || result.q}</span>
                    {result.phonetic && (
                      <span style={{ marginLeft: 6, color: '#6b7280', fontSize: 12 }}>
                        {result.phonetic}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="pp-mini-btn"
                      title="Nghe phát âm"
                      onClick={() => speakText(result.cowdi?.word || result.q, 0.95, result.audioUrl)}
                    >
                      <SvgIcon name="volume" size={13} />
                    </button>
                    <button
                      type="button"
                      className="pp-mini-btn"
                      title="Đọc chậm 0.55x"
                      onClick={() => speakText(result.cowdi?.word || result.q, 0.55, '')}
                    >
                      <SvgIcon name="slow" size={13} />
                    </button>
                    {result.isWordMode && (
                      <button
                        type="button"
                        className={`pp-mini-btn${result.saved ? ' is-saved' : ''}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={handleToggleSaveResult}
                      >
                        <SvgIcon name={result.saved ? 'check' : 'star'} size={12} />
                        <span>{result.saved ? 'Đã lưu' : 'Lưu'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ fontWeight: 700, fontSize: 14.5, color: '#111827' }}>
                  {result.cowdi?.meaningVi || result.translatedText}
                </div>

                {Array.isArray(result.altMeanings) && result.altMeanings.length > 0 && (
                  <div style={{ fontSize: 12, color: '#4b5563' }}>
                    <strong>Nghĩa khác:</strong> {result.altMeanings.join(', ')}
                  </div>
                )}

                {Array.isArray(result.definitions) &&
                  result.definitions.slice(0, 3).map((def, idx) => (
                    <div key={`${def.pos}-${idx}`} style={{ fontSize: 12, color: '#1f2937' }}>
                      <strong style={{ color: '#1d4ed8' }}>[{def.pos}]</strong> {def.vi}
                      {def.example && (
                        <div style={{ color: '#6b7280', fontStyle: 'italic', marginTop: 2 }}>
                          "{def.example}"
                        </div>
                      )}
                    </div>
                  ))}

                {result.cowdi?.memoryTip && (
                  <div className="pp-tip-box" style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    <SvgIcon name="bulb" size={14} />
                    <div>
                      <strong>Mẹo nhớ Cowdi:</strong> {result.cowdi.memoryTip}
                    </div>
                  </div>
                )}
              </div>
            )}

            {recent.length > 0 && (
              <>
                <div className="pp-section-title">Tra gần đây</div>
                <div className="pp-list">
                  {recent.slice(0, 6).map((item) => (
                    <div key={item.q} className="pp-list-item">
                      <div className="pp-item-row">
                        <span
                          className="pp-item-word"
                          onClick={() => handleLookup(item.q)}
                        >
                          {item.q}{' '}
                          {item.phonetic && (
                            <small style={{ fontWeight: 400, color: '#6b7280' }}>
                              {item.phonetic}
                            </small>
                          )}
                        </span>
                        <button
                          type="button"
                          className="pp-mini-btn"
                          onClick={() => speakText(item.q, 0.95, item.audioUrl)}
                        >
                          <SvgIcon name="volume" size={13} />
                        </button>
                      </div>
                      <div className="pp-item-meaning">{item.translatedText}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'saved' && (
          <>
            {!auth.loggedIn && savedWords.length >= 5 && (
              <div className="pp-sync-banner">
                <span>
                  Đăng nhập Cowdi miễn phí để sao lưu lên mây (tối đa 5.000 từ) và không mất từ!
                </span>
                <button
                  type="button"
                  className="pp-mini-btn"
                  onClick={() => openExternalUrl(getWebUrl('/?login=1&utm_source=cowdi_dict'))}
                >
                  Kết nối
                </button>
              </div>
            )}

            {savedWords.length > 4 && (
              <input
                type="text"
                className="pp-textarea"
                placeholder="Tìm trong sổ từ đã lưu..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
            )}

            {filteredSaved.length === 0 ? (
              <div className="pp-empty">
                <div style={{ marginBottom: 8, color: '#d97706' }}>
                  <SvgIcon name="bookmark" size={26} />
                </div>
                <strong>Chưa có từ vựng nào được lưu</strong>
                <p style={{ marginTop: 4 }}>
                  Double-click vào từ bất kỳ khi đọc báo tiếng Anh rồi bấm <b>Lưu</b> để thu thập từ kèm câu ví dụ thực tế!
                </p>
              </div>
            ) : (
              <div className="pp-list">
                {filteredSaved.map((item) => (
                  <div key={item.wordId} className="pp-list-item">
                    <div className="pp-item-row">
                      <div>
                        <span className="pp-item-word">{item.word}</span>
                        {item.phonetic && (
                          <span style={{ marginLeft: 6, color: '#6b7280', fontSize: 11.5 }}>
                            {item.phonetic}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="pp-mini-btn"
                          onClick={() => speakText(item.word, 0.95)}
                        >
                          <SvgIcon name="volume" size={13} />
                        </button>
                        <button
                          type="button"
                          className="pp-mini-btn"
                          title="Xóa khỏi sổ từ"
                          onClick={() => handleDeleteSaved(item.wordId)}
                        >
                          <SvgIcon name="trash" size={13} />
                        </button>
                      </div>
                    </div>
                    <div className="pp-item-meaning">
                      {item.pos ? `[${item.pos}] ` : ''}
                      {item.meaningVi}
                    </div>
                    {item.contextSentence && (
                      <div className="pp-item-context">"{item.contextSentence}"</div>
                    )}
                    {item.sourceDomain && item.sourceDomain !== 'cowdi-popup' && (
                      <div className="pp-domain-tag">Nguồn: {item.sourceDomain}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'settings' && (
          <div className="pp-list">
            {currentDomain && (
              <label className="pp-setting-row">
                <div className="pp-setting-label">
                  <strong>Bật trên {currentDomain}</strong>
                  <span>Tắt nếu không muốn hiện thẻ dịch trên trang này</span>
                </div>
                <input
                  type="checkbox"
                  checked={!isDomainDisabled && settings.enabled}
                  disabled={!settings.enabled}
                  onChange={handleToggleCurrentDomain}
                />
              </label>
            )}

            <label className="pp-setting-row">
              <div className="pp-setting-label">
                <strong>Bật Cowdi Dict toàn cục</strong>
                <span>Tạm dừng hoặc bật lại trên mọi trang web</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.enabled)}
                onChange={(e) => handlePatchSetting({ enabled: e.target.checked })}
              />
            </label>

            <label className="pp-setting-row">
              <div className="pp-setting-label">
                <strong>Double-click dịch từ đơn</strong>
                <span>Nhấp đúp chuột vào 1 từ tiếng Anh để xem nghĩa ngay</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.dblClickWord)}
                onChange={(e) => handlePatchSetting({ dblClickWord: e.target.checked })}
              />
            </label>

            <label className="pp-setting-row">
              <div className="pp-setting-label">
                <strong>Hiện nút nổi khi bôi đen câu</strong>
                <span>Hiện logo Cowdi nhỏ khi chọn cụm từ/đoạn văn</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.selectionBubble)}
                onChange={(e) => handlePatchSetting({ selectionBubble: e.target.checked })}
              />
            </label>

            <label className="pp-setting-row">
              <div className="pp-setting-label">
                <strong>Tự động phát âm từ đơn</strong>
                <span>Tự đọc từ tiếng Anh ngay khi thẻ dịch mở ra</span>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.autoSpeak)}
                onChange={(e) => handlePatchSetting({ autoSpeak: e.target.checked })}
              />
            </label>

            <div className="pp-setting-row">
              <div className="pp-setting-label">
                <strong>Giọng đọc ưu tiên</strong>
                <span>Áp dụng cho nút Nghe và Chậm</span>
              </div>
              <select
                className="pp-select"
                value={settings.voiceAccent || 'en-US'}
                onChange={(e) => handlePatchSetting({ voiceAccent: e.target.value })}
              >
                <option value="en-US">Anh - Mỹ (US)</option>
                <option value="en-GB">Anh - Anh (UK)</option>
              </select>
            </div>
          </div>
        )}
      </main>

      <footer className="pp-footer-cta">
        <a
          href={COWDI_WEB_URLS.REVIEW}
          className="pp-cta-link"
          onClick={(e) => {
            e.preventDefault();
            openExternalUrl(
              savedWords.length > 0
                ? getWebUrl(`/notebook?month=${currentMonthKey()}&utm_source=cowdi_dict`)
                : getWebUrl('/?utm_source=cowdi_dict')
            );
          }}
        >
          <img
            src="../icons/icon-32.png"
            alt=""
            style={{ width: 16, height: 16, objectFit: 'contain' }}
          />
          <span>
            {savedWords.length > 0
              ? `Mở sổ tay từ (${savedWords.length})`
              : 'Học tiếng Anh & Nuôi Pet trên Cowdi Web'}
          </span>
          <SvgIcon name="arrowRight" size={14} />
        </a>
      </footer>
    </div>
  );
}

// src/features/notebook/scan/BookScanPage.jsx — Quét sách (/notebook/scan) v5.0 (§4)
// Theo bản vẽ design/QuetSach.dc.html & design/KetQuaQuet.dc.html.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../../hooks/useUser';
import { useFocusMode } from '../../../components/layout/BookShell';
import { normalizeWordKey } from '../../../../shared/notebook-core.js';
import { getCowdiWordMap } from '../wordMapHelper';
import { getWordImage } from '../wordImage';
import { extractWords, suggestPageTitle } from './extractWords';
import { getOcrWorker, recognizeImageFile, recognizeSource, terminateOcrWorker } from './ocr';
import './scan.css';

function ScanResultTile({ item, selected, alreadyInNotebook, wordMap, onToggle }) {
  const [imgFailed, setImgFailed] = useState(false);
  const img = getWordImage(item.key, { wordMap, size: 'sm' });
  const note = alreadyInNotebook
    ? 'đã có trong sổ'
    : (item.known ? (item.meaning || '') : 'nghĩa tham khảo');

  return (
    <button
      type="button"
      className={`nb-scan-tile${selected ? ' is-on' : ' is-off'}`}
      aria-pressed={selected}
      onClick={() => onToggle(item.key)}
    >
      <div className="nb-scan-tile-art">
        {img.kind !== 'letter' && img.src && !imgFailed ? (
          <img
            src={img.src}
            alt=""
            width={80}
            height={80}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="nb-scan-tile-letter" aria-hidden="true">
            {img.letter || item.word.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <span className="nb-scan-tile-word">{item.word}</span>
      {note && <span className="nb-scan-tile-note">{note}</span>}
      <span className={`nb-scan-tile-dot${selected ? ' is-on' : ''}`} aria-hidden="true">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
    </button>
  );
}

export default function BookScanPage() {
  const navigate = useNavigate();
  const { userData, saveScannedBookPage } = useUser();
  const { setFocusMode } = useFocusMode();

  const wordMap = useMemo(() => getCowdiWordMap(), []);
  const existingNotebookEntries = userData?.notebook?.entries || {};
  const existingBookPages = useMemo(
    () => (Array.isArray(userData?.bookPages) ? userData.bookPages : (userData?.notebook?.bookPages || [])),
    [userData?.bookPages, userData?.notebook?.bookPages]
  );

  // 'camera' | 'processing' | 'result' | 'empty'
  const [step, setStep] = useState('camera');
  const [ocrReady, setOcrReady] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [cameraError, setCameraError] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [previewCount, setPreviewCount] = useState(0);

  const [foundItems, setFoundItems] = useState([]);
  const [selectedMap, setSelectedMap] = useState({});
  const [pageTitle, setPageTitle] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const previewBusyRef = useRef(false);

  useEffect(() => {
    setFocusMode(true);
    return () => setFocusMode(false);
  }, [setFocusMode]);

  const stopCamera = useCallback(() => {
    const s = streamRef.current;
    streamRef.current = null;
    if (s) {
      for (const t of s.getTracks()) t.stop();
    }
    setTorchOn(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Thiết bị này không hỗ trợ máy ảnh trực tiếp. Bạn có thể chọn ảnh có sẵn.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraError('Chưa có quyền máy ảnh. Bạn có thể cấp quyền hoặc chọn ảnh có sẵn bên dưới.');
    }
  }, []);

  // Khởi tạo OCR worker + bật camera khi vào màn
  useEffect(() => {
    let alive = true;
    getOcrWorker((pct) => {
      if (alive) setLoadPct(pct);
    })
      .then(() => {
        if (alive) setOcrReady(true);
      })
      .catch(() => {
        if (alive) setCameraError('Không tải được bộ đọc chữ. Bạn hãy thử lại.');
      });

    startCamera();

    return () => {
      alive = false;
      stopCamera();
      terminateOcrWorker();
    };
  }, [startCamera, stopCamera]);

  // Đọc thử khung hình nhỏ (800px) mỗi 800ms khi đang ngắm (§4.1)
  useEffect(() => {
    if (step !== 'camera' || !ocrReady) return undefined;
    const timer = setInterval(async () => {
      if (previewBusyRef.current) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      previewBusyRef.current = true;
      try {
        const txt = await recognizeSource(video, { maxDim: 800 });
        const words = extractWords(txt, wordMap);
        setPreviewCount(words.filter((w) => w.known).length || words.length);
      } catch {
        // ignore transient frame error
      } finally {
        previewBusyRef.current = false;
      }
    }, 800);
    return () => clearInterval(timer);
  }, [step, ocrReady, wordMap]);

  const applyOcrText = useCallback((rawText) => {
    const items = extractWords(rawText, wordMap);
    if (!items.length) {
      setFoundItems([]);
      setSelectedMap({});
      setStep('empty');
      return;
    }
    const sel = {};
    for (const it of items) {
      // Từ không có trong kho Cowdi mặc định không chọn (§4.1)
      sel[it.key] = Boolean(it.known);
    }
    setFoundItems(items);
    setSelectedMap(sel);
    setPageTitle(suggestPageTitle(rawText));
    setStep('result');
  }, [wordMap]);

  const handleCapture = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    setStep('processing');
    try {
      const text = await recognizeSource(video, { maxDim: 1600 });
      stopCamera();
      applyOcrText(text);
    } catch {
      setStep('empty');
    }
  }, [stopCamera, applyOcrText]);

  const handleFileChange = useCallback(async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStep('processing');
    stopCamera();
    try {
      const text = await recognizeImageFile(file, { maxDim: 1600 });
      applyOcrText(text);
    } catch {
      setStep('empty');
    }
  }, [stopCamera, applyOcrText]);

  const handleToggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track?.applyConstraints) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch { /* thiết bị không hỗ trợ đèn flash */ }
  }, [torchOn]);

  const handleRetake = useCallback(() => {
    setFoundItems([]);
    setSelectedMap({});
    setPreviewCount(0);
    setStep('camera');
    startCamera();
  }, [startCamera]);

  const handleToggleWord = useCallback((key) => {
    setSelectedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const selectedItems = useMemo(
    () => foundItems.filter((it) => selectedMap[it.key]),
    [foundItems, selectedMap]
  );

  const handleSave = useCallback((reviewImmediately) => {
    if (!selectedItems.length) return;
    const savedPage = typeof saveScannedBookPage === 'function'
      ? saveScannedBookPage({
          title: pageTitle.trim() || suggestPageTitle(''),
          items: selectedItems,
        })
      : null;

    if (reviewImmediately && savedPage?.id) {
      navigate(`/notebook?reviewBook=${encodeURIComponent(savedPage.id)}`);
    } else {
      navigate('/notebook');
    }
  }, [selectedItems, saveScannedBookPage, pageTitle, navigate]);

  if (step === 'camera' || step === 'processing') {
    const statusLabel = step === 'processing'
      ? 'Đang đọc chữ trên trang sách…'
      : !ocrReady
        ? `Đang chuẩn bị… ${loadPct}%`
        : previewCount > 0
          ? `Thấy ${previewCount} từ · Bạn hãy giữ máy yên rồi chụp`
          : 'Đưa trang sách vào khung rồi chụp';

    return (
      <div className="nb-scan-camera">
        <video ref={videoRef} className="nb-scan-video" playsInline muted autoPlay />

        <header className="nb-scan-cam-header">
          <button
            type="button"
            className="nb-scan-icon-btn"
            aria-label="Đóng"
            onClick={() => navigate('/notebook')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <span className="nb-scan-cam-title">Quét sách</span>
          <button
            type="button"
            className={`nb-scan-icon-btn${torchOn ? ' is-active' : ''}`}
            aria-label="Bật đèn"
            onClick={handleToggleTorch}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
            </svg>
          </button>
        </header>

        <div className="nb-scan-frame" aria-hidden="true">
          <span className="nb-scan-corner tl" />
          <span className="nb-scan-corner tr" />
          <span className="nb-scan-corner bl" />
          <span className="nb-scan-corner br" />
        </div>

        {cameraError && <div className="nb-scan-cam-error">{cameraError}</div>}

        <div className="nb-scan-cam-footer">
          <div className="nb-scan-pill" role="status">{statusLabel}</div>
          <div className="nb-scan-controls">
            <button
              type="button"
              className="nb-scan-gallery-btn"
              aria-label="Chọn ảnh có sẵn"
              disabled={step === 'processing'}
              onClick={() => fileInputRef.current?.click()}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="5" width="16" height="14" rx="2" />
                <circle cx="9" cy="10" r="1.5" />
                <path d="M20 16l-5-5-8 8" />
              </svg>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="nb-scan-file-input"
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="nb-scan-shutter"
              aria-label="Chụp"
              disabled={!ocrReady || step === 'processing' || Boolean(cameraError)}
              onClick={handleCapture}
            >
              <span className="nb-scan-shutter-inner" />
            </button>
            <span className="nb-scan-spacer" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  if (step === 'empty') {
    return (
      <div className="nb-scan-result-page">
        <header className="nb-scan-res-header">
          <button type="button" className="nb-scan-back-btn" aria-label="Quay lại" onClick={() => navigate('/notebook')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2f5e1e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <h1 className="nb-scan-res-title">Quét sách</h1>
        </header>
        <div className="nb-scan-empty-box">
          <p>Mình chưa đọc được chữ. Bạn hãy chụp gần hơn và đủ sáng.</p>
          <button type="button" className="nb-scan-cta" onClick={handleRetake}>
            Chụp lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="nb-scan-result-page">
      <header className="nb-scan-res-header">
        <button type="button" className="nb-scan-back-btn" aria-label="Chụp lại" onClick={handleRetake}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2f5e1e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <h1 className="nb-scan-res-title">Tìm thấy {foundItems.length} từ</h1>
      </header>

      <label className="nb-scan-field">
        <span className="nb-scan-field-label">Tên trang trong sổ</span>
        <input
          type="text"
          className="nb-scan-field-input"
          list="nb-scan-existing-pages"
          value={pageTitle}
          onChange={(e) => setPageTitle(e.target.value)}
        />
        <datalist id="nb-scan-existing-pages">
          {existingBookPages.map((p) => (
            <option key={p.id} value={p.title} />
          ))}
        </datalist>
      </label>

      <div className="nb-scan-hint">Chạm vào từ để bỏ nếu máy đọc nhầm.</div>

      <div className="nb-scan-grid">
        {foundItems.map((it) => (
          <ScanResultTile
            key={it.key}
            item={it}
            selected={Boolean(selectedMap[it.key])}
            alreadyInNotebook={Boolean(existingNotebookEntries[normalizeWordKey(it.word)])}
            wordMap={wordMap}
            onToggle={handleToggleWord}
          />
        ))}
      </div>

      <div className="nb-scan-res-footer">
        <button
          type="button"
          className="nb-scan-cta"
          disabled={selectedItems.length === 0}
          onClick={() => handleSave(true)}
        >
          {selectedItems.length > 0
            ? `Lưu ${selectedItems.length} từ và ôn ngay`
            : 'Chọn ít nhất 1 từ'}
        </button>
        <button
          type="button"
          className="nb-scan-secondary"
          disabled={selectedItems.length === 0}
          onClick={() => handleSave(false)}
        >
          Chỉ lưu, ôn sau
        </button>
        <div className="nb-scan-privacy">Ảnh chụp không được lưu lại, chỉ lưu danh sách từ.</div>
      </div>
    </div>
  );
}

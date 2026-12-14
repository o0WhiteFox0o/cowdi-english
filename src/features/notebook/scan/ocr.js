// src/features/notebook/scan/ocr.js — Đọc chữ trên máy bằng Tesseract.js v5 (§4.2, §4.4)
// - Tự host hoàn toàn trong public/ocr/ (worker.min.js, tesseract-core*, eng.traineddata.gz).
// - Import động chỉ khi mở màn Quét sách (bundle chính tăng 0 KB).
// - Ảnh chỉ nằm trong bộ nhớ (canvas), giải phóng ngay sau khi đọc; KHÔNG gửi mạng, KHÔNG lưu Storage.

let workerPromise = null;
let workerInstance = null;

/**
 * Tiền xử lý ảnh trên canvas 2D: thu cạnh dài về maxDim, chuyển xám, tăng tương phản nhẹ.
 */
export function preprocessToCanvas(source, maxDim = 1600) {
  const srcW = source.videoWidth || source.naturalWidth || source.width || 0;
  const srcH = source.videoHeight || source.naturalHeight || source.height || 0;
  if (!srcW || !srcH) throw new Error('Không đọc được kích thước ảnh');

  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, w, h);

  // Chuyển xám + tăng tương phản nhẹ (1.22x quanh 128) giúp chữ in sách nổi rõ
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const contrast = 1.22;
  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const adj = Math.max(0, Math.min(255, (gray - 128) * contrast + 128));
    d[i] = adj;
    d[i + 1] = adj;
    d[i + 2] = adj;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function releaseCanvas(canvas) {
  if (!canvas) return;
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch { /* ignore */ }
}

/**
 * Khởi tạo worker Tesseract.js v5 một lần duy nhất trong phiên.
 */
export async function getOcrWorker(onProgress) {
  if (workerInstance) return workerInstance;
  if (workerPromise) return workerPromise;

  workerPromise = (async () => {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng', 1, {
      workerPath: '/ocr/worker.min.js',
      corePath: '/ocr',
      langPath: '/ocr',
      cacheMethod: 'none',
      logger: (m) => {
        if (typeof onProgress === 'function' && typeof m?.progress === 'number') {
          onProgress(Math.round(m.progress * 100), m.status || '');
        }
      },
    });
    workerInstance = worker;
    return worker;
  })();

  try {
    return await workerPromise;
  } catch (err) {
    workerPromise = null;
    workerInstance = null;
    throw err;
  }
}

/**
 * Đọc chữ từ video/image/ImageBitmap; giải phóng canvas ngay khi xong.
 */
export async function recognizeSource(source, { maxDim = 1600, onProgress } = {}) {
  const worker = await getOcrWorker(onProgress);
  const canvas = preprocessToCanvas(source, maxDim);
  try {
    const { data } = await worker.recognize(canvas);
    return String(data?.text || '');
  } finally {
    releaseCanvas(canvas);
  }
}

/**
 * Đọc chữ từ File ảnh người dùng chọn (giải phóng ObjectURL / ImageBitmap ngay).
 */
export async function recognizeImageFile(file, { maxDim = 1600, onProgress } = {}) {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    try {
      return await recognizeSource(bmp, { maxDim, onProgress });
    } finally {
      bmp.close?.();
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không mở được ảnh đã chọn'));
      el.src = url;
    });
    return await recognizeSource(img, { maxDim, onProgress });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function terminateOcrWorker() {
  const w = workerInstance;
  workerInstance = null;
  workerPromise = null;
  if (w) {
    try {
      await w.terminate();
    } catch { /* ignore */ }
  }
}

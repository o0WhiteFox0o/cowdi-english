/**
 * Đọc response JSON an toàn — không ném SyntaxError khi nginx/Express trả HTML (502/504/404).
 * @param {Response} res
 * @returns {Promise<Record<string, any>>}
 */
export async function safeJson(res) {
  if (!res || typeof res.text !== 'function') {
    return { __nonJson: true, status: res?.status ?? 0 };
  }
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { __nonJson: true, status: res.status };
  }
}

/**
 * Chuẩn hoá thông báo lỗi kết nối Đấu trường theo đúng nguyên nhân thật.
 */
export function formatArenaError(err, res, data) {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (isOffline || err instanceof TypeError) {
    return 'Mất kết nối mạng, đang thử lại…';
  }
  const status = res?.status ?? data?.status ?? 0;
  if (status === 502 || status === 503 || status === 504 || data?.__nonJson) {
    return `Máy chủ đang khởi động lại, thử lại sau vài giây (mã ${status || 'mạng'}).`;
  }
  if (status === 429) {
    return data?.error || 'Bạn thao tác hơi nhanh, vui lòng thử lại sau vài giây.';
  }
  return data?.error || `Không thể kết nối máy chủ Đấu trường (mã ${status || 'không rõ'}).`;
}

/**
 * Gọi fetch có retry với backoff khi gặp lỗi mạng (TypeError) hoặc 5xx / __nonJson.
 */
export async function fetchWithRetry(doFetch, { retries = 3, delays = [500, 1000, 2000] } = {}) {
  let lastErr = null;
  let lastRes = null;
  let lastData = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await doFetch();
      const data = await safeJson(res);
      lastRes = res;
      lastData = data;
      lastErr = null;

      const isTransientStatus = res.status >= 500 || Boolean(data?.__nonJson);
      if (res.ok || !isTransientStatus || attempt === retries) {
        return { res, data, error: null };
      }
    } catch (err) {
      lastErr = err;
      lastRes = null;
      lastData = null;
      if (attempt === retries) {
        return { res: null, data: null, error: err };
      }
    }
    const waitMs = delays[Math.min(attempt, delays.length - 1)] ?? 1000;
    await new Promise((r) => setTimeout(r, waitMs));
  }

  return { res: lastRes, data: lastData, error: lastErr };
}

export function makeClientRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

import { useEffect, useRef } from 'react';

/**
 * Hook polling an toàn bằng setTimeout nối tiếp:
 * - Chỉ lên lịch lần kế tiếp sau khi lần gọi trước hoàn tất (không chồng request).
 * - Khi fn() ném lỗi hoặc trả về false: tự backoff (interval * 2, tối đa maxInterval).
 * - Khi thành công: đặt lại về interval gốc.
 * - Tạm dừng khi tab ẩn (document.hidden) và chạy lại ngay khi tab hiện trở lại.
 */
export function usePoll(fn, { interval = 2000, maxInterval = 10000, enabled = true, immediate = true } = {}) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    let timerId = null;
    let inFlight = false;
    let currentDelay = interval;

    const clearTimer = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const scheduleNext = (delay) => {
      clearTimer();
      if (cancelled || document.hidden) return;
      timerId = setTimeout(runOnce, delay);
    };

    const runOnce = async () => {
      if (cancelled || document.hidden || inFlight) return;
      inFlight = true;
      let ok = true;
      try {
        const res = await fnRef.current?.();
        if (res === false) ok = false;
      } catch {
        ok = false;
      } finally {
        inFlight = false;
      }

      if (cancelled) return;
      currentDelay = ok ? interval : Math.min(maxInterval, Math.max(interval, currentDelay * 2));
      scheduleNext(currentDelay);
    };

    const handleVisibility = () => {
      if (cancelled) return;
      if (document.hidden) {
        clearTimer();
      } else {
        currentDelay = interval;
        runOnce();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    if (!document.hidden) {
      if (immediate) {
        runOnce();
      } else {
        scheduleNext(interval);
      }
    }

    return () => {
      cancelled = true;
      clearTimer();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, interval, maxInterval, immediate]);
}

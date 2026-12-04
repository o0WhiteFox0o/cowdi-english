// Hook: máy có đọc được ngôn ngữ `lang` không, tự cập nhật khi trình duyệt nạp xong danh sách giọng.
// Dùng để ẩn nút loa tiếng Việt khi máy không có giọng vi-VN (SDD-FLASHCARD F2, spec V4).
import { useEffect, useState } from 'react';
import { canSpeak, getVoices, onVoicesChanged } from './speak';

export function useCanSpeak(lang = 'en', scope) {
  // Danh sách giọng chưa nạp → tạm coi là đọc được (tránh nút loa nhấp nháy rồi biến mất trên Chrome)
  const check = () => (getVoices().length === 0 ? true : canSpeak(lang, scope));
  const [ok, setOk] = useState(check);
  useEffect(() => {
    setOk(check());
    return onVoicesChanged(() => setOk(check()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, scope]);
  return ok;
}

// extension/src/shared/constants.js
// Hằng số cấu hình dùng chung cho Cowdi Dict v1.0 (SDD-COWDI-DICT-v1.0)

export const STORAGE_KEYS = {
  SETTINGS: 'cowdi_dict_settings',
  CACHE: 'cowdi_dict_cache',
  SAVED_LOCAL: 'cowdi_dict_saved_local',
  RECENT: 'cowdi_dict_recent',
  AUTH: 'cowdi_dict_auth',
};

export const LIMITS = {
  MAX_QUERY_CHARS: 1000,
  MAX_CACHEABLE_CHARS: 120,
  MAX_CACHE_ENTRIES: 500,
  CACHE_TTL_MS: 30 * 24 * 60 * 60 * 1000, // 30 ngày
  MAX_GUEST_SAVED: 500,
  MAX_USER_SAVED: 5000,
  MAX_RECENT_ITEMS: 12,
  MAX_CONTEXT_SENTENCE_CHARS: 600,
  GTX_TIMEOUT_MS: 4000,
  FALLBACK_TIMEOUT_MS: 5000,
};

export const DEFAULT_SETTINGS = {
  enabled: true,
  dblClickWord: true,
  selectionBubble: true,
  autoSpeak: false,
  voiceAccent: 'en-US',
  targetLang: 'vi',
  disabledDomains: [],
};

/** Nhãn UI khớp Sổ tay từ v3.2 (server trả wordStatusMap theo user_progress.notebook) */
export const WORD_STATUS_UI = {
  new:      { label: 'Chưa gặp',    color: '#D3D1C7' },
  learning: { label: 'Đã gặp',      color: '#97C459' },
  known:    { label: 'Đã nhớ',      color: '#3B6D11' },
  review:   { label: 'Có thể quên', color: '#EF9F27' },
};

export const COWDI_WEB_URLS = {
  HOME: 'https://cowdi.net/?utm_source=cowdi_dict',
  REVIEW: 'https://cowdi.net/notebook?utm_source=cowdi_dict',
  LOGIN: 'https://cowdi.net/?login=1&utm_source=cowdi_dict',
};

export const MSG_TYPES = {
  LOOKUP_TEXT: 'COWDI_DICT_LOOKUP_TEXT',
  TOGGLE_SAVE_WORD: 'COWDI_DICT_TOGGLE_SAVE_WORD',
  DELETE_SAVED_WORD: 'COWDI_DICT_DELETE_SAVED_WORD',
  GET_STATE: 'COWDI_DICT_GET_STATE',
  UPDATE_SETTINGS: 'COWDI_DICT_UPDATE_SETTINGS',
  TOGGLE_DOMAIN: 'COWDI_DICT_TOGGLE_DOMAIN',
  TRIGGER_SELECTION_TRANSLATE: 'COWDI_DICT_TRIGGER_SELECTION_TRANSLATE',
  COWDI_AUTH_TOKEN: 'COWDI_AUTH_TOKEN',
  SYNC_NOW: 'COWDI_DICT_SYNC_NOW',
};

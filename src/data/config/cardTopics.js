// src/data/config/cardTopics.js — Màu viền chủ đề thẻ từ Cowdi (GEMINI-FLASHCARD-QR v1.0 §2.4)

export const CARD_TOPIC_COLORS = {
  fruits: '#F59E2E',
  animals: '#4CA56B',
  body: '#4A8FD9',
  food: '#E8743B',
  home: '#9B6FD6',
  transport: '#3FA7B5',
  default: '#F59E2E',
};

const TOPIC_MAP = {
  // Exact keys
  fruits: 'fruits',
  fruit: 'fruits',
  animals: 'animals',
  animal: 'animals',
  nature: 'animals',
  body: 'body',
  human: 'body',
  health: 'body',
  food: 'food',
  eating: 'food',
  drinking: 'food',
  home: 'home',
  house: 'home',
  family: 'home',
  transport: 'transport',
  transportation: 'transport',
  travel: 'transport',
  'public-places': 'transport',
};

const TOPIC_LABELS = {
  fruits: 'Trái cây · Fruits',
  animals: 'Động vật · Animals',
  body: 'Cơ thể · Body',
  food: 'Đồ ăn · Food',
  home: 'Nhà cửa · Home',
  transport: 'Giao thông · Transport',
  default: 'Từ vựng · Cowdi',
};

/**
 * Ánh xạ id chủ đề / subtopic / category sang màu viền thẻ Cowdi.
 */
export function resolveCardTopicStyle({ topicId, subtopicId, topicLabel } = {}) {
  const sub = String(subtopicId || '').toLowerCase();
  const top = String(topicId || '').toLowerCase();

  let colorKey = 'default';
  if (sub.includes('fruit')) {
    colorKey = 'fruits';
  } else if (TOPIC_MAP[sub]) {
    colorKey = TOPIC_MAP[sub];
  } else if (TOPIC_MAP[top]) {
    colorKey = TOPIC_MAP[top];
  }

  return {
    colorKey,
    color: CARD_TOPIC_COLORS[colorKey] || CARD_TOPIC_COLORS.default,
    label: topicLabel || TOPIC_LABELS[colorKey] || TOPIC_LABELS.default,
  };
}

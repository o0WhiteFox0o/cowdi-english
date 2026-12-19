import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSEO } from '../hooks/useSEO';
import { SEO_CONFIGS } from '../data/seo-config';
import { LESSONS } from '../data/lessons';
import { VOCAB_TOPICS } from '../data/vocab-topics';
import { filterTopics } from '../../shared/content-rating';
import { useUser, useAdultVocab } from '../hooks/useUser';
import { usePet } from '../hooks/usePet';
import { useToast } from '../components/layout/Toast';
import { useSound } from '../hooks/useSound';
import Icon from '../components/Icon';
import { SpeechRecognitionAPI, scorePronunciation, getScoreLabel } from '../utils/speech';
import { speakQuiet, stopSpeaking } from '../audio/speak';
import { resolveImage, resolveTitle, resolveWordCardArt, wordMediaKey } from '../utils/imageOverrides';
import { getGroup, getGroupOfPath } from '../data/config/groups';
import Flashcard from '../components/learn/Flashcard';
import {
  recordSeen,
  todayDateStr,
  normalizeWordKey,
  isWordRemembered,
  isWordMayForget,
  SEEN_REMEMBER_THRESHOLD,
  CORRECT_REMEMBER_THRESHOLD,
} from '../../shared/notebook-core.js';
import {
  orderCards,
  wordStatus as getWordMemoryStatus,
  isMaybeForgotten,
  WORD_STATUS_UI,
  getWordId,
} from '../features/vocab/wordProgress';

// ── Views: topics → subtopics → words (flashcard / list) ──────────────



const TOPIC_HEADER_ICONS = {
  human: '/image/subtopics/human/icon.webp',
  eating: '/image/icons/eating-icon.webp',
  drinking: '/image/icons/drinking-icon.webp',
  house: '/image/icons/house-icon.webp',
  transportation: '/image/icons/transportation-icon.webp',
  love: '/image/icons/love-icon.webp',
  numbers: '/image/icons/numbers-icon.webp',
  sports: '/image/icons/sports-icon.webp',
  holidays: '/image/icons/holidays-icon.webp',
  animals: '/image/icons/animals-icon.webp',
  nature: '/image/icons/nature-icon.webp',
  'public-places': '/image/icons/public-places-icon.webp',
  countries: '/image/icons/countries-icon.webp',
  clothing: '/image/icons/clothing-icon.webp',
  education: '/image/icons/education-icon.webp',
  jobs: '/image/icons/jobs-icon.webp',
  health: '/image/icons/health-icon.webp',
  technology: '/image/icons/technology-icon.webp',
  business: '/image/icons/business-icon.webp',
  arts: '/image/icons/arts-icon.webp',
  science: '/image/icons/science-icon.webp',
  'daily-life': '/image/icons/daily-life-icon.webp',
  society: '/image/icons/society-icon.webp',
  environment: '/image/icons/environment-icon.webp',
  'core-b1-c1': '/image/icons/core-b1-c1-icon.webp',
};

const TOPIC_DISPLAY_NAMES = {
  transportation: 'Transport',
  'public-places': 'Places',
};

const TOPIC_ART_IMAGES = {
  human: '/image/topics/human.webp',
  eating: '/image/topics/eating.webp',
  drinking: '/image/topics/drinking.webp',
  house: '/image/topics/house.webp',
  transportation: '/image/topics/transportation.webp',
  love: '/image/topics/love.webp',
  numbers: '/image/topics/numbers.webp',
  sports: '/image/topics/sports.webp',
  holidays: '/image/topics/holidays.webp',
  animals: '/image/topics/animals.webp',
  nature: '/image/topics/nature.webp',
  'public-places': '/image/topics/public-places.webp',
  countries: '/image/topics/countries.webp',
  clothing: '/image/topics/clothing.webp',
  education: '/image/topics/education.webp',
  jobs: '/image/topics/jobs.webp',
  health: '/image/topics/health.webp',
  technology: '/image/topics/technology.webp',
  business: '/image/topics/business.webp',
  arts: '/image/topics/arts.webp',
  science: '/image/topics/science.webp',
  'daily-life': '/image/topics/daily-life.webp',
  society: '/image/topics/society.webp',
  environment: '/image/topics/environment.webp',
  'core-b1-c1': '/image/topics/core-b1-c1.webp',
};

const TOPIC_PALETTES = {
  human: { bg: '#A6C8E8', border: '#336B9B', banner: '#1A4D78' },
  eating: { bg: '#FFEAA7', border: '#D48A14', banner: '#B86F00' },
  drinking: { bg: '#E4D3C5', border: '#7A5240', banner: '#553424' },
  house: { bg: '#F5BDBD', border: '#C0393B', banner: '#8F1E20' },
  transportation: { bg: '#D3D8DE', border: '#5C646E', banner: '#373D45' },
  love: { bg: '#FBC4D6', border: '#D81B60', banner: '#9C0D3E' },
  numbers: { bg: '#DCD4EE', border: '#673AB7', banner: '#452187' },
  sports: { bg: '#C8E6C9', border: '#2E7D32', banner: '#1B5E20' },
  holidays: { bg: '#FFE0B2', border: '#EF6C00', banner: '#B84500' },
  animals: { bg: '#DCEDC8', border: '#689F38', banner: '#466D1E' },
  nature: { bg: '#B2DFDB', border: '#00897B', banner: '#005B52' },
  'public-places': { bg: '#CFD8DC', border: '#455A64', banner: '#263238' },
  countries: { bg: '#B3E5FC', border: '#0288D1', banner: '#01579B' },
  clothing: { bg: '#FCE7F3', border: '#DB2777', banner: '#9D174D' },
  education: { bg: '#DBEAFE', border: '#2563EB', banner: '#1E40AF' },
  jobs: { bg: '#E0F2FE', border: '#0284C7', banner: '#075985' },
  health: { bg: '#D1FAE5', border: '#059669', banner: '#065F46' },
  technology: { bg: '#E0E7FF', border: '#4F46E5', banner: '#3730A3' },
  business: { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },
  arts: { bg: '#F3E8FF', border: '#9333EA', banner: '#6B21A8' },
  science: { bg: '#CFFAFE', border: '#0891B2', banner: '#155E75' },
  'daily-life': { bg: '#FFEDD5', border: '#EA580C', banner: '#9A3412' },
  society: { bg: '#E2E8F0', border: '#475569', banner: '#1E293B' },
  environment: { bg: '#DCFCE7', border: '#16A34A', banner: '#166534' },
  'core-b1-c1': { bg: '#FEE2E2', border: '#DC2626', banner: '#991B1B' },
};

const SUBTOPIC_ART_IMAGES = {
  // Human Topic
  'human-body': '/image/subtopics/human/body.webp',
  'human-appearance': '/image/subtopics/human/appearance.webp',
  'human-personality': '/image/subtopics/human/personality.webp',
  'human-emotions': '/image/subtopics/human/emotions.webp',
  'human-family': '/image/subtopics/human/family.webp',
  'human-lifecycle': '/image/subtopics/human/lifecycle.webp',
  'human-more': '/image/subtopics/human/more.webp',

  // Eating Topic
  'eating-fruits': '/image/subtopics/eating/fruits.webp',
  'eating-vegetables': '/image/subtopics/eating/vegetables.webp',
  'eating-meat-seafood': '/image/subtopics/eating/meat_seafood.webp',
  'eating-cooking': '/image/subtopics/eating/cooking.webp',
  'eating-meals': '/image/subtopics/eating/meals.webp',
  'eating-taste': '/image/subtopics/eating/taste.webp',
  'eating-more': '/image/subtopics/eating/more.webp',

  // Drinking Topic
  'drinking-hot': '/image/subtopics/drinking/hot.webp',
  'drinking-cold': '/image/subtopics/drinking/cold.webp',
  'drinking-dairy': '/image/subtopics/drinking/dairy.webp',
  'drinking-actions': '/image/subtopics/drinking/actions.webp',
  'drinking-more': '/image/subtopics/drinking/more.webp',

  // House Topic
  'house-rooms': '/image/subtopics/house/rooms.webp',
  'house-furniture': '/image/subtopics/house/furniture.webp',
  'house-appliances': '/image/subtopics/house/appliances.webp',
  'house-chores': '/image/subtopics/house/chores.webp',
  'house-more': '/image/subtopics/house/more.webp',

  // Transportation Topic
  'transport-vehicles': '/image/subtopics/transportation/vehicles.webp',
  'transport-road': '/image/subtopics/transportation/road.webp',
  'transport-actions': '/image/subtopics/transportation/actions.webp',
  'transportation-more': '/image/subtopics/transportation/more.webp',

  // Love Topic
  'love-feelings': '/image/subtopics/love/feelings.webp',
  'love-relationships': '/image/subtopics/love/relationships.webp',
  'love-dating': '/image/subtopics/love/dating.webp',
  'love-more': '/image/subtopics/love/more.webp',

  // Numbers Topic
  'numbers-basic': '/image/subtopics/numbers/basic.webp',
  'numbers-ordinal': '/image/subtopics/numbers/ordinal.webp',
  'numbers-math': '/image/subtopics/numbers/math.webp',
  'numbers-more': '/image/subtopics/numbers/more.webp',

  // Sports Topic
  'sports-types': '/image/subtopics/sports/types.webp',
  'sports-actions': '/image/subtopics/sports/actions.webp',
  'sports-more': '/image/subtopics/sports/more.webp',

  // Holidays Topic
  'holidays-types': '/image/subtopics/holidays/types.webp',
  'holidays-activities': '/image/subtopics/holidays/activities.webp',
  'holidays-more': '/image/subtopics/holidays/more.webp',

  // Animals Topic
  'animals-pets': '/image/subtopics/animals/pets.webp',
  'animals-wild': '/image/subtopics/animals/wild.webp',
  'animals-sea': '/image/subtopics/animals/sea.webp',
  'animals-more': '/image/subtopics/animals/more.webp',

  // Nature Topic
  'nature-weather': '/image/subtopics/nature/weather.webp',
  'nature-landscape': '/image/subtopics/nature/landscape.webp',
  'nature-plants': '/image/subtopics/nature/plants.webp',
  'nature-more': '/image/subtopics/nature/more.webp',

  // Public Places Topic
  'places-services': '/image/subtopics/public-places/services.webp',
  'places-shopping': '/image/subtopics/public-places/shopping.webp',
  'places-entertainment': '/image/subtopics/public-places/entertainment.webp',
  'public-places-more': '/image/subtopics/public-places/more.webp',

  // Countries Topic
  'countries-asia': '/image/subtopics/countries/asia.webp',
  'countries-world': '/image/subtopics/countries/world.webp',
  'countries-language': '/image/subtopics/countries/languages.webp',
  'countries-more': '/image/subtopics/countries/more.webp',

  // Clothing
  'clothing-tops-bottoms': '/image/subtopics/clothing/tops-bottoms.webp',
  'clothing-shoes-accessories': '/image/subtopics/clothing/shoes-accessories.webp',
  'clothing-fabrics-style': '/image/subtopics/clothing/fabrics-style.webp',
  'clothing-shopping-fitting': '/image/subtopics/clothing/shopping-fitting.webp',

  // Education
  'education-classroom': '/image/subtopics/education/classroom.webp',
  'education-subjects': '/image/subtopics/education/subjects.webp',
  'education-exams-study': '/image/subtopics/education/exams-study.webp',
  'education-campus': '/image/subtopics/education/campus.webp',

  // Jobs
  'jobs-professions': '/image/subtopics/jobs/professions.webp',
  'jobs-office': '/image/subtopics/jobs/office.webp',
  'jobs-career': '/image/subtopics/jobs/career.webp',
  'jobs-work-skills': '/image/subtopics/jobs/work-skills.webp',

  // Health
  'health-symptoms': '/image/subtopics/health/symptoms.webp',
  'health-clinic': '/image/subtopics/health/clinic.webp',
  'health-fitness': '/image/subtopics/health/fitness.webp',
  'health-mental-health': '/image/subtopics/health/mental-health.webp',

  // Technology
  'technology-devices': '/image/subtopics/technology/devices.webp',
  'technology-internet': '/image/subtopics/technology/internet.webp',
  'technology-ai-digital': '/image/subtopics/technology/ai-digital.webp',
  'technology-security': '/image/subtopics/technology/security.webp',

  // Business
  'business-money-banking': '/image/subtopics/business/money-banking.webp',
  'business-marketing': '/image/subtopics/business/marketing.webp',
  'business-management': '/image/subtopics/business/management.webp',
  'business-economy': '/image/subtopics/business/economy.webp',

  // Arts
  'arts-music': '/image/subtopics/arts/music.webp',
  'arts-visual-art': '/image/subtopics/arts/visual-art.webp',
  'arts-cinema-books': '/image/subtopics/arts/cinema-books.webp',
  'arts-performing': '/image/subtopics/arts/performing.webp',

  // Science
  'science-physics-chem': '/image/subtopics/science/physics-chem.webp',
  'science-biology-lab': '/image/subtopics/science/biology-lab.webp',
  'science-space': '/image/subtopics/science/space.webp',
  'science-innovation': '/image/subtopics/science/innovation.webp',

  // Daily Life
  'daily-life-routine': '/image/subtopics/daily-life/routine.webp',
  'daily-life-hobbies': '/image/subtopics/daily-life/hobbies.webp',
  'daily-life-time-calendar': '/image/subtopics/daily-life/time-calendar.webp',
  'daily-life-etiquette': '/image/subtopics/daily-life/etiquette.webp',

  // Society
  'society-community': '/image/subtopics/society/community.webp',
  'society-law-justice': '/image/subtopics/society/law-justice.webp',
  'society-media-news': '/image/subtopics/society/media-news.webp',
  'society-global-issues': '/image/subtopics/society/global-issues.webp',

  // Environment
  'environment-climate': '/image/subtopics/environment/climate.webp',
  'environment-green-energy': '/image/subtopics/environment/green-energy.webp',
  'environment-conservation': '/image/subtopics/environment/conservation.webp',
  'environment-disasters': '/image/subtopics/environment/disasters.webp',

  // Core B1-C1
  'core-action-verbs': '/image/subtopics/core-b1-c1/action-verbs.webp',
  'core-thinking-feeling': '/image/subtopics/core-b1-c1/thinking-feeling.webp',
  'core-adjectives': '/image/subtopics/core-b1-c1/adjectives.webp',
  'core-phrasal-verbs': '/image/subtopics/core-b1-c1/phrasal-verbs.webp',
};

const SUBTOPIC_PALETTES = {
  // Human Topic
  'human-body': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'human-appearance': { bg: '#FCE7F3', border: '#DB2777', banner: '#BE185D' },
  'human-personality': { bg: '#DDD6FE', border: '#7C3AED', banner: '#6D28D9' },
  'human-emotions': { bg: '#BAE6FD', border: '#0284C7', banner: '#0369A1' },
  'human-family': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'human-lifecycle': { bg: '#A7F3D0', border: '#059669', banner: '#047857' },
  'human-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Eating Topic
  'eating-fruits': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'eating-vegetables': { bg: '#BBF7D0', border: '#16A34A', banner: '#15803D' },
  'eating-meat-seafood': { bg: '#FED7AA', border: '#E11D48', banner: '#BE123C' },
  'eating-cooking': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },
  'eating-meals': { bg: '#FED7AA', border: '#D97706', banner: '#B45309' },
  'eating-taste': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },
  'eating-more': { bg: '#BAE6FD', border: '#0284C7', banner: '#0369A1' },

  // Drinking Topic
  'drinking-hot': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'drinking-cold': { bg: '#BAE6FD', border: '#0284C7', banner: '#0369A1' },
  'drinking-dairy': { bg: '#E0E7FF', border: '#4F46E5', banner: '#4338CA' },
  'drinking-actions': { bg: '#CFFAFE', border: '#0891B2', banner: '#0E7490' },
  'drinking-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // House Topic
  'house-rooms': { bg: '#FFEDD5', border: '#EA580C', banner: '#C2410C' },
  'house-furniture': { bg: '#DCFCE7', border: '#16A34A', banner: '#15803D' },
  'house-appliances': { bg: '#CFFAFE', border: '#0891B2', banner: '#0E7490' },
  'house-chores': { bg: '#F3E8FF', border: '#9333EA', banner: '#7E22CE' },
  'house-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Transportation Topic
  'transport-vehicles': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'transport-road': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },
  'transport-actions': { bg: '#BAE6FD', border: '#0284C7', banner: '#0369A1' },
  'transportation-more': { bg: '#E2E8F0', border: '#475569', banner: '#334155' },

  // Love Topic
  'love-feelings': { bg: '#FCE7F3', border: '#DB2777', banner: '#BE185D' },
  'love-relationships': { bg: '#FFE4E6', border: '#E11D48', banner: '#BE123C' },
  'love-dating': { bg: '#F3E8FF', border: '#9333EA', banner: '#7E22CE' },
  'love-more': { bg: '#FDF2F8', border: '#EC4899', banner: '#DB2777' },

  // Numbers Topic
  'numbers-basic': { bg: '#E0E7FF', border: '#4F46E5', banner: '#4338CA' },
  'numbers-ordinal': { bg: '#DCFCE7', border: '#16A34A', banner: '#15803D' },
  'numbers-math': { bg: '#F5F3FF', border: '#7C3AED', banner: '#6D28D9' },
  'numbers-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Sports Topic
  'sports-types': { bg: '#DCFCE7', border: '#16A34A', banner: '#15803D' },
  'sports-actions': { bg: '#ECFCCB', border: '#65A30D', banner: '#4D7C0F' },
  'sports-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Holidays Topic
  'holidays-types': { bg: '#FFE0B2', border: '#EF6C00', banner: '#B84500' },
  'holidays-activities': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'holidays-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Animals Topic
  'animals-pets': { bg: '#DCEDC8', border: '#689F38', banner: '#466D1E' },
  'animals-wild': { bg: '#FED7AA', border: '#D97706', banner: '#B45309' },
  'animals-sea': { bg: '#BAE6FD', border: '#0284C7', banner: '#0369A1' },
  'animals-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Nature Topic
  'nature-weather': { bg: '#BAE6FD', border: '#0284C7', banner: '#0369A1' },
  'nature-landscape': { bg: '#A7F3D0', border: '#059669', banner: '#047857' },
  'nature-plants': { bg: '#DCFCE7', border: '#16A34A', banner: '#15803D' },
  'nature-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Public Places Topic
  'places-services': { bg: '#CFD8DC', border: '#455A64', banner: '#263238' },
  'places-shopping': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'places-entertainment': { bg: '#DDD6FE', border: '#7C3AED', banner: '#6D28D9' },
  'public-places-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // Countries Topic
  'countries-asia': { bg: '#FEE2E2', border: '#DC2626', banner: '#B91C1C' },
  'countries-world': { bg: '#B3E5FC', border: '#0288D1', banner: '#01579B' },
  'countries-language': { bg: '#E0E7FF', border: '#4F46E5', banner: '#4338CA' },
  'countries-more': { bg: '#FEF08A', border: '#CA8A04', banner: '#A16207' },

  // 12 chủ đề mới (Oxford 5000+)
  'clothing-tops-bottoms': { bg: '#FCE7F3', border: '#DB2777', banner: '#9D174D' },
  'clothing-shoes-accessories': { bg: '#FED7AA', border: '#EA580C', banner: '#C2410C' },
  'clothing-fabrics-style': { bg: '#F3E8FF', border: '#9333EA', banner: '#6B21A8' },
  'clothing-shopping-fitting': { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },

  'education-classroom': { bg: '#DBEAFE', border: '#2563EB', banner: '#1E40AF' },
  'education-subjects': { bg: '#E0E7FF', border: '#4F46E5', banner: '#3730A3' },
  'education-exams-study': { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },
  'education-campus': { bg: '#CCFBF1', border: '#0D9488', banner: '#115E59' },

  'jobs-professions': { bg: '#E0F2FE', border: '#0284C7', banner: '#075985' },
  'jobs-office': { bg: '#E2E8F0', border: '#475569', banner: '#1E293B' },
  'jobs-career': { bg: '#D1FAE5', border: '#059669', banner: '#065F46' },
  'jobs-work-skills': { bg: '#EDE9FE', border: '#7C3AED', banner: '#5B21B6' },

  'health-symptoms': { bg: '#FEE2E2', border: '#DC2626', banner: '#991B1B' },
  'health-clinic': { bg: '#CFFAFE', border: '#0891B2', banner: '#155E75' },
  'health-fitness': { bg: '#DCFCE7', border: '#16A34A', banner: '#166534' },
  'health-mental-health': { bg: '#E0E7FF', border: '#4F46E5', banner: '#3730A3' },

  'technology-devices': { bg: '#E0E7FF', border: '#4F46E5', banner: '#3730A3' },
  'technology-internet': { bg: '#DBEAFE', border: '#2563EB', banner: '#1E40AF' },
  'technology-ai-digital': { bg: '#F3E8FF', border: '#9333EA', banner: '#6B21A8' },
  'technology-security': { bg: '#CCFBF1', border: '#0D9488', banner: '#115E59' },

  'business-money-banking': { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },
  'business-marketing': { bg: '#FCE7F3', border: '#DB2777', banner: '#9D174D' },
  'business-management': { bg: '#DBEAFE', border: '#2563EB', banner: '#1E40AF' },
  'business-economy': { bg: '#D1FAE5', border: '#059669', banner: '#065F46' },

  'arts-music': { bg: '#F3E8FF', border: '#9333EA', banner: '#6B21A8' },
  'arts-visual-art': { bg: '#FCE7F3', border: '#DB2777', banner: '#9D174D' },
  'arts-cinema-books': { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },
  'arts-performing': { bg: '#FFEDD5', border: '#EA580C', banner: '#9A3412' },

  'science-physics-chem': { bg: '#CFFAFE', border: '#0891B2', banner: '#155E75' },
  'science-biology-lab': { bg: '#D1FAE5', border: '#059669', banner: '#065F46' },
  'science-space': { bg: '#E0E7FF', border: '#4F46E5', banner: '#3730A3' },
  'science-innovation': { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },

  'daily-life-routine': { bg: '#FFEDD5', border: '#EA580C', banner: '#9A3412' },
  'daily-life-hobbies': { bg: '#FCE7F3', border: '#DB2777', banner: '#9D174D' },
  'daily-life-time-calendar': { bg: '#DBEAFE', border: '#2563EB', banner: '#1E40AF' },
  'daily-life-etiquette': { bg: '#D1FAE5', border: '#059669', banner: '#065F46' },

  'society-community': { bg: '#E0F2FE', border: '#0284C7', banner: '#075985' },
  'society-law-justice': { bg: '#E2E8F0', border: '#475569', banner: '#1E293B' },
  'society-media-news': { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },
  'society-global-issues': { bg: '#CCFBF1', border: '#0D9488', banner: '#115E59' },

  'environment-climate': { bg: '#CFFAFE', border: '#0891B2', banner: '#155E75' },
  'environment-green-energy': { bg: '#DCFCE7', border: '#16A34A', banner: '#166534' },
  'environment-conservation': { bg: '#D1FAE5', border: '#059669', banner: '#065F46' },
  'environment-disasters': { bg: '#FEE2E2', border: '#DC2626', banner: '#991B1B' },

  'core-action-verbs': { bg: '#FEE2E2', border: '#DC2626', banner: '#991B1B' },
  'core-thinking-feeling': { bg: '#E0E7FF', border: '#4F46E5', banner: '#3730A3' },
  'core-adjectives': { bg: '#FEF3C7', border: '#D97706', banner: '#92400E' },
  'core-phrasal-verbs': { bg: '#F3E8FF', border: '#9333EA', banner: '#6B21A8' },
};

const SUBTOPIC_DISPLAY_NAMES = {
  // Human Topic
  'human-body': { en: 'Body Parts', vi: 'Bộ phận cơ thể' },
  'human-appearance': { en: 'Appearance', vi: 'Ngoại hình' },
  'human-personality': { en: 'Personality', vi: 'Tính cách' },
  'human-emotions': { en: 'Emotions', vi: 'Cảm xúc' },
  'human-family': { en: 'Family', vi: 'Gia đình' },
  'human-lifecycle': { en: 'Life Stages', vi: 'Giai đoạn sống' },
  'human-more': { en: 'More', vi: 'Mở rộng' },

  // Eating Topic
  'eating-fruits': { en: 'Fruits', vi: 'Trái cây' },
  'eating-vegetables': { en: 'Vegetables', vi: 'Rau củ' },
  'eating-meat-seafood': { en: 'Meat & Seafood', vi: 'Thịt & Hải sản' },
  'eating-cooking': { en: 'Cooking', vi: 'Nấu ăn & Gia vị' },
  'eating-meals': { en: 'Meals', vi: 'Bữa ăn & Món ăn' },
  'eating-taste': { en: 'Taste', vi: 'Vị & Kết cấu' },
  'eating-more': { en: 'More', vi: 'Mở rộng' },

  // Drinking Topic
  'drinking-hot': { en: 'Hot Drinks', vi: 'Đồ uống nóng' },
  'drinking-cold': { en: 'Cold Drinks', vi: 'Đồ uống lạnh' },
  'drinking-dairy': { en: 'Dairy & Milk', vi: 'Sữa & Chế phẩm' },
  'drinking-actions': { en: 'Drinking', vi: 'Hành động uống' },
  'drinking-more': { en: 'More', vi: 'Mở rộng' },

  // House Topic
  'house-rooms': { en: 'Rooms', vi: 'Các phòng' },
  'house-furniture': { en: 'Furniture', vi: 'Nội thất' },
  'house-appliances': { en: 'Appliances', vi: 'Thiết bị gia dụng' },
  'house-chores': { en: 'Housework', vi: 'Việc nhà' },
  'house-more': { en: 'More', vi: 'Mở rộng' },

  // Transportation Topic
  'transport-vehicles': { en: 'Vehicles', vi: 'Phương tiện' },
  'transport-road': { en: 'Road Traffic', vi: 'Đường & Giao thông' },
  'transport-actions': { en: 'Travel', vi: 'Hành động đi lại' },
  'transportation-more': { en: 'More', vi: 'Mở rộng' },

  // Love Topic
  'love-feelings': { en: 'Feelings', vi: 'Cảm xúc yêu' },
  'love-relationships': { en: 'Relationships', vi: 'Mối quan hệ' },
  'love-dating': { en: 'Dating', vi: 'Hẹn hò & Kết hôn' },
  'love-more': { en: 'More', vi: 'Mở rộng' },

  // Numbers Topic
  'numbers-basic': { en: 'Cardinal', vi: 'Số đếm cơ bản' },
  'numbers-ordinal': { en: 'Ordinal', vi: 'Số thứ tự' },
  'numbers-math': { en: 'Math', vi: 'Toán & Đo lường' },
  'numbers-more': { en: 'More', vi: 'Mở rộng' },

  // Sports Topic
  'sports-types': { en: 'Sports', vi: 'Các môn thể thao' },
  'sports-actions': { en: 'Fitness', vi: 'Tập luyện & Dụng cụ' },
  'sports-more': { en: 'More', vi: 'Mở rộng' },

  // Holidays Topic
  'holidays-types': { en: 'Holidays', vi: 'Các ngày lễ' },
  'holidays-activities': { en: 'Celebrations', vi: 'Hoạt động lễ hội' },
  'holidays-more': { en: 'More', vi: 'Mở rộng' },

  // Animals Topic
  'animals-pets': { en: 'Pets & Farm', vi: 'Thú cưng & Gia súc' },
  'animals-wild': { en: 'Wild Animals', vi: 'Động vật hoang dã' },
  'animals-sea': { en: 'Sea Life', vi: 'Sinh vật biển' },
  'animals-more': { en: 'More', vi: 'Mở rộng' },

  // Nature Topic
  'nature-weather': { en: 'Weather', vi: 'Thời tiết' },
  'nature-landscape': { en: 'Landscape', vi: 'Địa hình' },
  'nature-plants': { en: 'Plants', vi: 'Cây cối & Hoa' },
  'nature-more': { en: 'More', vi: 'Mở rộng' },

  // Public Places Topic
  'places-services': { en: 'Services', vi: 'Dịch vụ & Tòa nhà' },
  'places-shopping': { en: 'Shopping', vi: 'Mua sắm & Ăn uống' },
  'places-entertainment': { en: 'Leisure', vi: 'Giải trí' },
  'public-places-more': { en: 'More', vi: 'Mở rộng' },

  // Countries Topic
  'countries-asia': { en: 'Asia', vi: 'Châu Á' },
  'countries-world': { en: 'Americas & Europe', vi: 'Châu Mỹ & Châu Âu' },
  'countries-language': { en: 'Languages', vi: 'Ngôn ngữ & Quốc tịch' },
  'countries-more': { en: 'More', vi: 'Mở rộng' },
};

function VocabWordArtThumb({ word, directImage = null, eager = false, size = 80 }) {
  const [failed, setFailed] = useState(false);
  const wordText = String(word || '').trim();
  const customOverride = directImage || resolveImage(wordMediaKey(wordText), null);
  const cardArt = customOverride ? null : resolveWordCardArt(wordText);
  const imgSrc = customOverride || cardArt?.sm || cardArt?.src || null;

  useEffect(() => {
    setFailed(false);
  }, [wordText, imgSrc]);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 16,
        background: '#FFFDF7',
        border: '1.5px solid #EAE2D3',
        boxShadow: '0 2px 6px rgba(58, 48, 64, 0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        padding: 4,
      }}
    >
      {imgSrc && !failed ? (
        <img
          src={imgSrc}
          srcSet={cardArt?.srcSet || undefined}
          sizes={cardArt?.srcSet ? `${size}px` : undefined}
          alt={wordText}
          width={size - 8}
          height={size - 8}
          loading={eager ? undefined : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            borderRadius: 12,
          }}
        />
      ) : (
        <span
          aria-hidden="true"
          style={{
            fontSize: '1.6rem',
            fontWeight: 800,
            color: '#6B5D4D',
            lineHeight: 1,
          }}
        >
          {wordText.charAt(0).toUpperCase() || '?'}
        </span>
      )}
    </div>
  );
}

function getFormulaMemoryBadge(wordObj, notebookEntries, wordProgressMap, groupRules, legacyStatus) {
  const nbEntry = notebookEntries?.[normalizeWordKey(wordObj.word)];
  const wp = wordProgressMap?.[getWordId(wordObj)];
  const memStatus = getWordMemoryStatus(wp, groupRules);

  if (isWordMayForget(nbEntry) || memStatus === 'review') {
    return {
      state: 'review',
      label: 'Cần ôn lại',
      bg: '#FEF3C7',
      color: '#B45309',
      border: '#FCD34D',
      cardBorder: '#F59E0B',
    };
  }
  if (isWordRemembered(nbEntry) || memStatus === 'known' || legacyStatus === 'learned') {
    return {
      state: 'remembered',
      label: 'Đã nhớ',
      bg: '#DCFCE7',
      color: '#15803D',
      border: '#86EFAC',
      cardBorder: '#22C55E',
    };
  }
  if (nbEntry || memStatus === 'learning' || legacyStatus === 'learning') {
    const seen = Math.min(
      Number(nbEntry?.seenCount) || Number(wp?.encounterTotal) || 1,
      SEEN_REMEMBER_THRESHOLD,
    );
    const correct = Number(nbEntry?.correctCount) || Number(wp?.correctTotal) || 0;
    return {
      state: 'learning',
      label: `Đã gặp ${seen}/${SEEN_REMEMBER_THRESHOLD}${correct > 0 ? ` · Đúng ${correct}/${CORRECT_REMEMBER_THRESHOLD}` : ''}`,
      bg: '#F1F5F9',
      color: '#475569',
      border: '#CBD5E1',
      cardBorder: '',
    };
  }
  return null;
}

export default function VocabularyPage() {
  useSEO(SEO_CONFIGS['/vocabulary']);
  const { userData, getWordStatus, recordWordEncounter, updateNotebook } = useUser();
  const { onVocabReview } = usePet();
  const showToast = useToast();
  const { play, muted } = useSound();

  const groupRules = useMemo(() => (
    getGroupOfPath(userData.activePath)?.rules
    || getGroup(userData.learnerGroup)?.rules
    || getGroup('intermediate')?.rules
  ), [userData.activePath, userData.learnerGroup]);

  const fcRunSetRef = useRef(new Set());
  const wordProgressRef = useRef(userData.wordProgress || {});
  wordProgressRef.current = userData.wordProgress || {};
  const [fcOrderedCards, setFcOrderedCards] = useState([]);
  const [fcReviewAtOpen, setFcReviewAtOpen] = useState(0);
  const [fcReviewOnly, setFcReviewOnly] = useState(false);
  const [fcCompleteNotice, setFcCompleteNotice] = useState(null);
  const [fcRunTick, setFcRunTick] = useState(0);

  // Listen to Admin Image Manager real-time overrides
  const [, setOverrideTick] = useState(0);
  useEffect(() => {
    const handler = () => setOverrideTick((t) => t + 1);
    window.addEventListener('cowdi-image-override-changed', handler);
    return () => window.removeEventListener('cowdi-image-override-changed', handler);
  }, []);

  // Navigation state qua URL search params (hỗ trợ nút Back trình duyệt quay lại từng cấp)
  const adultVocab = useAdultVocab();
  const visibleTopics = useMemo(() => filterTopics(VOCAB_TOPICS, { adult: adultVocab }), [adultVocab]);
  const [searchParams, setSearchParams] = useSearchParams();
  const topicParam = searchParams.get('topic');
  const subParam = searchParams.get('sub');

  const selectedTopic = useMemo(() => {
    if (!topicParam) return null;
    return visibleTopics.find((t) => t.id === topicParam) || null;
  }, [topicParam, visibleTopics]);

  const selectedSub = useMemo(() => {
    if (!selectedTopic || !subParam) return null;
    return selectedTopic.subtopics.find((s) => s.id === subParam) || null;
  }, [selectedTopic, subParam]);

  const view = useMemo(() => {
    if (selectedSub) return 'words';
    if (selectedTopic) return 'subtopics';
    return 'topics';
  }, [selectedTopic, selectedSub]);

  // Word view state
  const [mode, setMode] = useState('flashcard');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [search, setSearch] = useState('');

  // Speech Recognition State (gắn theo từ đang bấm mic ở chế độ Danh sách)
  const [isRecording, setIsRecording] = useState(false);
  const [activeMicWord, setActiveMicWord] = useState('');
  const [transcript, setTranscript] = useState('');
  const [speakResult, setSpeakResult] = useState(null);
  const [recError, setRecError] = useState('');
  const recognitionRef = useRef(null);
  const listRunSetRef = useRef(new Set());

  useEffect(() => {
    listRunSetRef.current = new Set();
    setActiveMicWord('');
    setSpeakResult(null);
    setRecError('');
  }, [selectedSub?.id]);

  // Lesson-based words (original)
  const lessonWords = useMemo(() => LESSONS.flatMap((l) => l.vocabulary), []);

  // Topic-based total word count (theo quyền xem hiện tại)
  const topicWordCount = useMemo(
    () => visibleTopics.reduce((sum, t) => sum + t.subtopics.reduce((s, sub) => s + sub.words.length, 0), 0),
    [visibleTopics]
  );

  // Current word list for word view
  const activeWords = useMemo(() => {
    if (view === 'words' && selectedSub) return selectedSub.words;
    return [];
  }, [view, selectedSub]);

  const filteredWords = useMemo(() => {
    if (!search) return activeWords;
    const s = search.toLowerCase();
    return activeWords.filter(
      (w) => w.word.toLowerCase().includes(s) || w.meaning.toLowerCase().includes(s)
    );
  }, [activeWords, search]);

  const currentWord = filteredWords[cardIndex] || filteredWords[0];

  // Chốt thứ tự thẻ khi mở Flashcard chủ đề hoặc đổi từ khoá tìm kiếm (F5)
  useEffect(() => {
    if (view !== 'words' || mode !== 'flashcard') return;
    const prog = wordProgressRef.current;
    fcRunSetRef.current = new Set();
    const ordered = orderCards(filteredWords, prog, groupRules);
    const reviewList = ordered.filter((w) => getWordMemoryStatus(prog[getWordId(w)], groupRules) === 'review');
    setFcOrderedCards(fcReviewOnly && reviewList.length > 0 ? reviewList : ordered);
    setFcReviewAtOpen(reviewList.length);
    setFcCompleteNotice(null);
    setFcRunTick((t) => t + 1);
  }, [view, mode, selectedSub?.id, search, fcReviewOnly, groupRules]);

  const handleTopicEncounter = useCallback((cardObj) => {
    recordWordEncounter(cardObj, fcRunSetRef.current, groupRules);
  }, [recordWordEncounter, groupRules]);

  const getTopicDotInfo = useCallback((cardObj) => {
    const p = (userData.wordProgress || {})[getWordId(cardObj)];
    const st = getWordMemoryStatus(p, groupRules);
    const ui = WORD_STATUS_UI[st] || WORD_STATUS_UI.new;
    return {
      color: ui.color,
      label: ui.label,
      maybeForgotten: isMaybeForgotten(p, groupRules),
    };
  }, [userData.wordProgress, groupRules]);

  const recordListStudy = useCallback((cardObj) => {
    if (!cardObj?.word) return;
    recordWordEncounter(cardObj, listRunSetRef.current, groupRules);
    updateNotebook?.((nb) =>
      recordSeen(nb, cardObj.word, todayDateStr(), {
        meaning: cardObj.meaning || '',
        pos: cardObj.pos || cardObj.partOfSpeech || '',
        illustration: cardObj.illustration || '',
        source: 'lesson',
      }).nextState
    );
  }, [recordWordEncounter, updateNotebook, groupRules]);

  const notebookEntries = userData.notebook?.entries || {};
  const wordProgressMap = userData.wordProgress || {};

  const isFormulaRemembered = useCallback((w) => {
    const nbEntry = notebookEntries[normalizeWordKey(w.word)];
    const wp = wordProgressMap[getWordId(w)];
    return isWordRemembered(nbEntry)
      || getWordMemoryStatus(wp, groupRules) === 'known'
      || getWordStatus(w.word) === 'learned';
  }, [notebookEntries, wordProgressMap, groupRules, getWordStatus]);

  // Progress helpers (tự động tính theo công thức ghi nhớ, không cần bấm tay)
  const getSubtopicProgress = useCallback((sub) => {
    const learned = sub.words.filter((w) => isFormulaRemembered(w)).length;
    return { learned, total: sub.words.length };
  }, [isFormulaRemembered]);

  const getTopicProgress = useCallback((topic) => {
    let learned = 0, total = 0;
    topic.subtopics.forEach((sub) => {
      const p = getSubtopicProgress(sub);
      learned += p.learned;
      total += p.total;
    });
    return { learned, total };
  }, [getSubtopicProgress]);

  const speakWord = useCallback((text, rate = 0.85, cardObj = null) => {
    if (!text) return;
    if (cardObj) recordListStudy(cardObj);
    speakQuiet(text, { lang: 'en', rate });
  }, [recordListStudy]);

  const speakSlow = useCallback((text, cardObj = null) => speakWord(text, 0.55, cardObj), [speakWord]);

  const startRecording = useCallback((expectedText, cardObj = null) => {
    if (cardObj) recordListStudy(cardObj);
    setActiveMicWord(expectedText);
    if (!SpeechRecognitionAPI) {
      setRecError('Trình duyệt không hỗ trợ nhận diện giọng nói. Vui lòng dùng Chrome hoặc Edge.');
      return;
    }
    stopSpeaking();

    setTranscript('');
    setSpeakResult(null);
    setRecError('');
    setIsRecording(true);

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    let latestSpoken = '';
    let scored = false;
    const scoreNow = (text) => {
      if (scored) return;
      scored = true;
      setIsRecording(false);
      const clean = String(text || '').trim();
      if (!clean) return;
      setTranscript(clean);
      const result = scorePronunciation(expectedText, clean);
      setSpeakResult(result);
      if (result.score >= 70) play('correct');
      else if (result.score >= 40) play('click');
      else play('wrong');
    };

    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const text = String(last?.[0]?.transcript || '').trim();
      if (text) {
        latestSpoken = text;
        setTranscript(text);
      }
      if (last?.isFinal && text) {
        scoreNow(text);
      }
    };
    recognition.onerror = (event) => {
      if (scored) return;
      if (latestSpoken && event.error !== 'not-allowed' && event.error !== 'service-not-allowed') {
        scoreNow(latestSpoken);
        return;
      }
      scored = true;
      setIsRecording(false);
      if (event.error === 'no-speech') {
        setRecError('Không nghe thấy giọng nói. Hãy nói to hơn nhé!');
      } else if (event.error === 'not-allowed') {
        setRecError('Trình duyệt chưa cấp quyền microphone.');
      } else {
        setRecError('Lỗi nhận diện giọng nói.');
      }
    };
    recognition.onend = () => {
      if (!scored && latestSpoken) scoreNow(latestSpoken);
      else setIsRecording(false);
    };
    recognition.start();
  }, [play]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setIsRecording(false);
  }, []);

  function openTopic(topic) {
    setSearchParams({ topic: topic.id });
  }

  function openSubtopic(sub) {
    if (selectedTopic) {
      setSearchParams({ topic: selectedTopic.id, sub: sub.id });
    }
    setCardIndex(0);
    setFlipped(false);
    setSearch('');
  }

  function goBack() {
    if (view === 'words' && selectedTopic) {
      setSearchParams({ topic: selectedTopic.id });
    } else {
      setSearchParams({});
    }
  }

  function nextCard() {
    setFlipped(false);
    setSpeakResult(null);
    setTranscript('');
    setRecError('');
    play('flip');
    setCardIndex((i) => (i + 1) % filteredWords.length);
  }

  function prevCard() {
    setFlipped(false);
    setSpeakResult(null);
    setTranscript('');
    setRecError('');
    play('flip');
    setCardIndex((i) => (i - 1 + filteredWords.length) % filteredWords.length);
  }

  const formulaRememberedTotal = useMemo(() => {
    const set = new Set();
    for (const [k, entry] of Object.entries(notebookEntries)) {
      if (isWordRemembered(entry)) set.add(k);
    }
    for (const [wid, wp] of Object.entries(wordProgressMap)) {
      if (getWordMemoryStatus(wp, groupRules) === 'known') set.add(wid);
    }
    return Math.max(set.size, userData.wordsLearned || 0);
  }, [notebookEntries, wordProgressMap, groupRules, userData.wordsLearned]);

  // ─── Topics Mind Map ───────────────────────────────────────────────────
  if (view === 'topics') {
    return (
      <div className="fade-in">
        <div className="text-center mb-4">
          <h2 className="fw-bold">
            <i className="fas fa-language text-cowdi me-2"></i>Từ vựng
          </h2>
          <p className="text-muted">
            {topicWordCount + lessonWords.length} từ ({visibleTopics.length} chủ đề + {lessonWords.length} từ bài học) | Đã nhớ: {formulaRememberedTotal}
          </p>
        </div>

        {/* Hero — Cowdi Super mascot */}
        <div className="vocab-hero mb-4">
          <div className="vocab-hero-badge">
            <img
              src="/assets/images/pets/Cowdi/Cowdi_super.webp"
              alt="Cowdi Super"
              className="vocab-hero-img"
              fetchpriority="high"
            />
            <div className="vocab-hero-ring" aria-hidden />
            <div className="vocab-hero-caption">
              <span className="vocab-hero-title">Cowdi</span>
              <span className="vocab-hero-sub">Từ vựng</span>
            </div>
          </div>
        </div>

        {/* Topic Trading Cards Grid */}
        <div className="vocab-topics-container mb-4">
          <div className="topic-cards-grid">
            {visibleTopics.map((topic) => {
              const progress = getTopicProgress(topic);
              const pct = progress.total > 0 ? Math.round((progress.learned / progress.total) * 100) : 0;
              const palette = TOPIC_PALETTES[topic.id] || {
                bg: topic.color ? `${topic.color}25` : '#EEF2F6',
                border: topic.color || '#3B82F6',
                banner: topic.color || '#1D4ED8',
              };
              const rawArtUrl = TOPIC_ART_IMAGES[topic.id] || `/image/art/${topic.id}.webp`;
              const artUrl = resolveImage(topic.id, rawArtUrl);
              const lessonCount = topic.subtopics ? topic.subtopics.length : 0;
              const topicDisplayName = TOPIC_DISPLAY_NAMES[topic.id] || topic.name;
              const displayEn = resolveTitle(topic.id, 'en', topicDisplayName);
              const displayVi = resolveTitle(topic.id, 'vi', topic.nameVi);

              return (
                <div
                  key={topic.id}
                  className="topic-card-item"
                  style={{
                    '--card-bg': palette.bg,
                    '--card-border': palette.border,
                    '--card-banner': palette.banner,
                  }}
                  onClick={() => openTopic(topic)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openTopic(topic); }}
                >
                  {/* Inner Illustration Frame with Glass Reflection */}
                  <div className="topic-card-frame">
                    <img
                      src={artUrl}
                      alt={topic.name}
                      className="topic-card-art"
                      loading="lazy"
                    />
                  </div>

                  {/* Middle Pill Banner */}
                  <div className="topic-card-banner">
                    <span className="topic-card-banner-decor">◆</span>
                    <span className="topic-card-banner-title">{displayEn}</span>
                    <span className="topic-card-banner-decor">◆</span>
                  </div>

                  {/* Bottom Footer */}
                  <div className="topic-card-footer">
                    <div className="topic-card-footer-left">
                      <div className="topic-card-vi">{displayVi}</div>
                      <div className="topic-card-lessons">
                        <i className="fas fa-book-open me-1"></i>{lessonCount} bài học
                      </div>
                    </div>
                    <div className="topic-card-footer-right">
                      <span className="topic-card-count">{progress.total} TỪ</span>
                    </div>
                  </div>

                  {/* Progress Bar at Bottom */}
                  {pct > 0 && (
                    <div className="topic-card-progress">
                      <div
                        className="topic-card-progress-bar"
                        style={{ width: `${pct}%`, backgroundColor: palette.banner }}
                      ></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Lesson vocab quick access */}
        <div className="card shadow-sm" style={{ maxWidth: 780, margin: '0 auto' }}>
          <div className="card-body text-center">
            <h5 className="fw-bold mb-2"><Icon name="books" size={20} /> Từ vựng bài học</h5>
            <p className="text-muted small mb-0">{lessonWords.length} từ từ {LESSONS.length} bài học</p>
          </div>
        </div>
      </div>
    );
  }

  // ─── Subtopics View ────────────────────────────────────────────────────
  if (view === 'subtopics' && selectedTopic) {
    const topicProgress = getTopicProgress(selectedTopic);
    return (
      <div className="fade-in">
        <button className="btn btn-sm btn-outline-secondary mb-3" onClick={goBack}>
          <Icon name="arrowLeft" size={14} /> Quay lại
        </button>

        <div className="text-center mb-4">
          <div className="mb-2 text-center">
            {(() => {
              const headerIconUrl = resolveImage(selectedTopic.id + '-icon', TOPIC_HEADER_ICONS[selectedTopic.id])
                || resolveImage(selectedTopic.id, TOPIC_ART_IMAGES[selectedTopic.id]);
              if (headerIconUrl) {
                return (
                  <img
                    src={headerIconUrl}
                    alt={selectedTopic.name}
                    fetchpriority="high"
                    style={{
                      width: 180,
                      height: 180,
                      objectFit: 'contain',
                      filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.15))',
                      display: 'inline-block',
                    }}
                  />
                );
              }
              return null;
            })()}
          </div>
          <h2 className="fw-bold" style={{ color: selectedTopic.color }}>
            {selectedTopic.name}
          </h2>
          <p className="text-muted">{selectedTopic.description}</p>
          <p className="text-muted small">
            {topicProgress.learned} / {topicProgress.total} từ đã thuộc
          </p>
          <div className="progress mx-auto" style={{ maxWidth: 300, height: 8 }}>
            <div
              className="progress-bar"
              style={{
                width: `${topicProgress.total > 0 ? (topicProgress.learned / topicProgress.total) * 100 : 0}%`,
                backgroundColor: selectedTopic.color,
              }}
            ></div>
          </div>
        </div>

        <div className="vocab-topics-container mb-4">
          <div className="topic-cards-grid">
            {selectedTopic.subtopics.map((sub) => {
            const prog = getSubtopicProgress(sub);
            const pct = prog.total > 0 ? Math.round((prog.learned / prog.total) * 100) : 0;
            const rawArtUrl = SUBTOPIC_ART_IMAGES[sub.id];
            const artUrl = resolveImage(sub.id, rawArtUrl);
            const palette = SUBTOPIC_PALETTES[sub.id] || {
              bg: selectedTopic.color ? `${selectedTopic.color}25` : '#EEF2F6',
              border: selectedTopic.color || '#3B82F6',
              banner: selectedTopic.color || '#1D4ED8',
            };
            const displayInfo = SUBTOPIC_DISPLAY_NAMES[sub.id] || { en: sub.name, vi: sub.nameVi };
            const enTitle = resolveTitle(sub.id, 'en', displayInfo.en);
            const viTitle = resolveTitle(sub.id, 'vi', displayInfo.vi);

            return (
              <div
                key={sub.id}
                className="topic-card-item"
                style={{
                  '--card-bg': palette.bg,
                  '--card-border': palette.border,
                  '--card-banner': palette.banner,
                }}
                onClick={() => openSubtopic(sub)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openSubtopic(sub); }}
              >
                {/* Inner Illustration Frame with Glass Reflection */}
                <div className="topic-card-frame">
                  {artUrl ? (
                    <img
                      src={artUrl}
                      alt={sub.name}
                      className="topic-card-art"
                      loading="lazy"
                    />
                  ) : (
                    <div className="d-flex align-items-center justify-content-center h-100">
                      <VocabWordArtThumb word={sub.words?.[0]?.word || sub.name} size={96} />
                    </div>
                  )}
                </div>

                {/* Middle Pill Banner */}
                <div className="topic-card-banner">
                  <span className="topic-card-banner-decor">◆</span>
                  <span className="topic-card-banner-title">{enTitle}</span>
                  <span className="topic-card-banner-decor">◆</span>
                </div>

                {/* Bottom Footer matching Image 1 */}
                <div className="topic-card-footer">
                  <div className="topic-card-footer-left">
                    <span className="topic-card-vi">{viTitle}</span>
                    <span className="topic-card-lessons">
                      <i className="fas fa-layer-group me-1"></i>{prog.total} từ
                    </span>
                  </div>
                  <div className="topic-card-footer-right">
                    <span className="topic-card-count">{prog.learned > 0 ? `${prog.learned}/${prog.total}` : '+XP'}</span>
                  </div>
                </div>

                {/* Progress Bar at Bottom */}
                {pct > 0 && (
                  <div className="topic-card-progress">
                    <div
                      className="topic-card-progress-bar"
                      style={{ width: `${pct}%`, backgroundColor: palette.banner }}
                    ></div>
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </div>
      </div>
    );
  }

  // ─── Words View (flashcard / list) ─────────────────────────────────────
  const subHeaderArt = selectedSub
    ? (resolveImage(selectedSub.id, SUBTOPIC_ART_IMAGES[selectedSub.id])
      || (selectedTopic ? resolveImage(selectedTopic.id + '-icon', TOPIC_HEADER_ICONS[selectedTopic.id]) : null))
    : null;
  const subDisplay = (selectedSub && SUBTOPIC_DISPLAY_NAMES[selectedSub.id])
    || { en: selectedSub?.name || '', vi: selectedSub?.nameVi || '' };
  const subTitleEn = selectedSub ? resolveTitle(selectedSub.id, 'en', subDisplay.en) : '';
  const subTitleVi = selectedSub ? resolveTitle(selectedSub.id, 'vi', subDisplay.vi) : '';

  return (
    <div className="fade-in">
      <button className="btn btn-sm btn-outline-secondary mb-3" onClick={goBack}>
        <Icon name="arrowLeft" size={14} /> Quay lại
      </button>

      <div className="text-center mb-3">
        {subHeaderArt && (
          <div className="mb-2 d-flex justify-content-center">
            <img
              src={subHeaderArt}
              alt={subTitleEn}
              fetchpriority="high"
              width={88}
              height={112}
              style={{
                width: 88,
                height: 112,
                objectFit: 'cover',
                borderRadius: 16,
                border: '2px solid rgba(58, 48, 64, 0.14)',
                boxShadow: '0 6px 16px rgba(58, 48, 64, 0.10)',
                background: '#FFFDF7',
              }}
            />
          </div>
        )}
        <h3 className="fw-bold mb-1">{subTitleEn}</h3>
        <p className="text-muted small mb-0">{subTitleVi} — {filteredWords.length} từ</p>
      </div>

      {/* Controls */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div className="btn-group">
          <button
            className={`btn btn-sm ${mode === 'flashcard' ? 'btn-cowdi-primary' : 'btn-outline-secondary'}`}
            onClick={() => setMode('flashcard')}
          >
            <Icon name="cards" size={14} /> Flashcard
          </button>
          <button
            className={`btn btn-sm ${mode === 'list' ? 'btn-cowdi-primary' : 'btn-outline-secondary'}`}
            onClick={() => setMode('list')}
          >
            <Icon name="clipboard" size={14} /> Danh sách
          </button>
        </div>
        <div className="position-relative" style={{ maxWidth: 280, width: '100%' }}>
          <span
            className="position-absolute top-50 translate-middle-y d-inline-flex align-items-center"
            style={{ left: 12, pointerEvents: 'none' }}
          >
            <Icon name="search" size={15} />
          </span>
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: 36 }}
            placeholder="Tìm từ vựng..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCardIndex(0); setFlipped(false); }}
          />
        </div>
      </div>

      {/* Flashcard mode (SDD-FLASHCARD-AUDIO-UX v1.4) */}
      {mode === 'flashcard' && filteredWords.length > 0 && (
        <div className="d-flex flex-column align-items-center">
          {fcReviewOnly && (
            <div className="mb-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setFcReviewOnly(false)}
              >
                ← Quay lại đủ {filteredWords.length} thẻ
              </button>
            </div>
          )}
          <Flashcard
            cards={fcOrderedCards.length > 0 ? fcOrderedCards : filteredWords}
            topicId={selectedTopic?.id || null}
            subtopicId={selectedSub?.id || null}
            ttsRate={groupRules?.ttsRate || 0.85}
            muted={muted}
            onEncounter={handleTopicEncounter}
            getCardDotInfo={getTopicDotInfo}
            completeNotice={fcCompleteNotice}
            onStartReviewOnly={() => setFcReviewOnly(true)}
            onComplete={() => {
              const total = (fcOrderedCards.length > 0 ? fcOrderedCards : filteredWords).length;
              const msg = fcReviewAtOpen > 0 && !fcReviewOnly
                ? `Xong ${total} thẻ! Có ${fcReviewAtOpen} từ cần ôn`
                : `Xong ${total} thẻ!`;
              setFcCompleteNotice({ text: msg, reviewCount: fcReviewOnly ? 0 : fcReviewAtOpen });
              showToast(msg, 'success');
              onVocabReview?.();
            }}
            resetKey={`${selectedSub?.id || ''}-${search}-${fcReviewOnly}-${fcRunTick}`}
          />
        </div>
      )}

      {/* List mode — Ảnh thẻ minh hoạ chuẩn + Trạng thái ghi nhớ tự động theo công thức (không dùng 2 nút xác nhận) */}
      {mode === 'list' && (
        <div className="row g-3">
          {filteredWords.map((w, idx) => {
            const badge = getFormulaMemoryBadge(
              w,
              notebookEntries,
              wordProgressMap,
              groupRules,
              getWordStatus(w.word),
            );
            const isMicHere = isRecording && activeMicWord === w.word;
            const showMicFeedback = activeMicWord === w.word && (speakResult || recError);
            const examplesList = Array.isArray(w.examples) && w.examples.length > 0
              ? w.examples
              : (w.example ? [{ en: w.example, vi: w.exampleVi || '' }] : []);

            return (
              <div className="col-12" key={w.word}>
                <div
                  className="card shadow-sm"
                  style={{
                    borderRadius: 18,
                    borderColor: badge?.cardBorder || 'rgba(58, 48, 64, 0.12)',
                    borderWidth: badge?.cardBorder ? 1.5 : 1,
                    background: '#FFFFFF',
                  }}
                >
                  <div className="card-body d-flex align-items-start gap-3 py-3 px-3">
                    <VocabWordArtThumb
                      word={w.word}
                      directImage={w.image}
                      eager={idx < 4}
                      size={80}
                    />

                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                      <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="fw-bold text-cowdi-primary" style={{ fontSize: '1.12rem' }}>
                            {w.word}
                          </span>
                          {(w.pos || w.partOfSpeech) && (
                            <span
                              className="badge bg-light text-secondary border"
                              style={{ fontSize: '0.7rem', fontWeight: 600 }}
                            >
                              {w.pos || w.partOfSpeech}
                            </span>
                          )}
                          {w.phonetic && (
                            <span className="text-muted font-monospace small">{w.phonetic}</span>
                          )}
                          <div className="d-inline-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1"
                              title="Đọc từ"
                              aria-label={`Đọc từ ${w.word}`}
                              onClick={() => speakWord(w.word, 0.85, w)}
                            >
                              <Icon name="sound" size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1"
                              title="Đọc chậm"
                              aria-label={`Đọc chậm từ ${w.word}`}
                              onClick={() => speakSlow(w.word, w)}
                            >
                              <Icon name="snail" size={14} />
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm rounded-pill px-2 py-1 ${isMicHere ? 'btn-danger' : 'btn-outline-secondary'}`}
                              title="Luyện phát âm"
                              aria-label={`Luyện phát âm từ ${w.word}`}
                              onClick={() => {
                                if (isMicHere) stopRecording();
                                else startRecording(w.word, w);
                              }}
                            >
                              <Icon name="mic" size={14} />
                            </button>
                          </div>
                        </div>

                        {badge && (
                          <span
                            className="d-inline-flex align-items-center gap-1 rounded-pill px-2 py-1 small fw-bold"
                            style={{
                              backgroundColor: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                              fontSize: '0.73rem',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {badge.state === 'remembered' && <Icon name="check" size={13} />}
                            <span>{badge.label}</span>
                          </span>
                        )}
                      </div>

                      <div className="fw-semibold mt-1" style={{ color: '#2D2632', fontSize: '0.98rem' }}>
                        {w.meaning}
                      </div>

                      {showMicFeedback && (
                        <div className="mt-2 small">
                          {recError ? (
                            <span className="text-danger">{recError}</span>
                          ) : speakResult ? (
                            <span className="badge bg-light text-dark border">
                              Bạn đọc: "{transcript}" — {speakResult.score}% ({getScoreLabel(speakResult.score)?.text || ''})
                            </span>
                          ) : null}
                        </div>
                      )}

                      {examplesList.length > 0 && (
                        <div className="mt-2 d-flex flex-column gap-1">
                          {examplesList.map((ex, i) => (
                            <div
                              key={i}
                              className="d-flex align-items-center justify-content-between gap-2 rounded-3 px-2 py-1"
                              style={{ background: '#FAF8F3' }}
                            >
                              <div className="text-muted small fst-italic" style={{ minWidth: 0 }}>
                                {ex.context && (
                                  <span
                                    className="badge bg-info-subtle text-info me-1"
                                    style={{ fontSize: '0.65rem', fontStyle: 'normal' }}
                                  >
                                    {ex.context}
                                  </span>
                                )}
                                "{ex.en}"
                                {ex.vi && (
                                  <span className="text-muted ms-1" style={{ fontStyle: 'normal' }}>
                                    — {ex.vi}
                                  </span>
                                )}
                              </div>
                              <div className="d-inline-flex align-items-center gap-1" style={{ flexShrink: 0 }}>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-link p-1 text-decoration-none"
                                  title="Đọc câu"
                                  aria-label="Đọc câu ví dụ"
                                  onClick={() => speakWord(ex.en, 0.85, w)}
                                >
                                  <Icon name="sound" size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-link p-1 text-decoration-none"
                                  title="Đọc chậm"
                                  aria-label="Đọc chậm câu ví dụ"
                                  onClick={() => speakSlow(ex.en, w)}
                                >
                                  <Icon name="snail" size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {w.memoryTip && (
                        <div className="mt-2 small" style={{ color: '#b8860b' }}>
                          <Icon name="bulb" size={13} /> {w.memoryTip}
                        </div>
                      )}
                      {w.related && (
                        <div className="mt-1 small" style={{ color: '#0d6efd' }}>
                          <Icon name="link" size={13} /> {w.related}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}



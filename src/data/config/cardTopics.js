// src/data/config/cardTopics.js — Màu viền & nhãn chủ đề thẻ từ Cowdi (GEMINI-FLASHCARD-QR v1.0 §2.4)

export const CARD_TOPIC_COLORS = {
  fruits: '#F59E2E',
  animals: '#4CA56B',
  body: '#4A8FD9',
  food: '#E8743B',
  drinking: '#8C6239',
  home: '#9B6FD6',
  transport: '#3FA7B5',
  love: '#E86A92',
  numbers: '#7B68EE',
  sports: '#38A169',
  holidays: '#E07A5F',
  nature: '#2E9E8F',
  places: '#5C7C99',
  countries: '#3B82C4',
  clothing: '#EC4899',
  education: '#3B82F6',
  jobs: '#0EA5E9',
  health: '#10B981',
  technology: '#6366F1',
  business: '#F59E0B',
  arts: '#A855F7',
  science: '#06B6D4',
  'daily-life': '#FB923C',
  society: '#64748B',
  environment: '#16A34A',
  'core-b1-c1': '#EF4444',
  default: '#F59E2E',
};

const TOPIC_MAP = {
  fruits: 'fruits',
  fruit: 'fruits',
  animals: 'animals',
  animal: 'animals',
  nature: 'nature',
  body: 'body',
  human: 'body',
  health: 'body',
  person: 'body',
  food: 'food',
  eating: 'food',
  drinking: 'drinking',
  home: 'home',
  house: 'home',
  family: 'home',
  transport: 'transport',
  transportation: 'transport',
  travel: 'transport',
  'public-places': 'places',
  love: 'love',
  numbers: 'numbers',
  number: 'numbers',
  sports: 'sports',
  holidays: 'holidays',
  countries: 'countries',
  clothing: 'clothing',
  education: 'education',
  jobs: 'jobs',
  technology: 'technology',
  business: 'business',
  arts: 'arts',
  science: 'science',
  'daily-life': 'daily-life',
  society: 'society',
  environment: 'environment',
  'core-b1-c1': 'core-b1-c1',
};

const TOPIC_LABELS = {
  // 13 chủ đề chính
  human: 'Con người · Human',
  eating: 'Ăn uống · Eating',
  drinking: 'Đồ uống · Drinking',
  house: 'Nhà cửa · House',
  transportation: 'Giao thông · Transport',
  love: 'Tình cảm · Love',
  numbers: 'Số đếm · Numbers',
  number: 'Số đếm · Numbers',
  sports: 'Thể thao · Sports',
  holidays: 'Lễ hội · Holidays',
  animals: 'Động vật · Animals',
  animal: 'Động vật · Animals',
  nature: 'Thiên nhiên · Nature',
  'public-places': 'Địa điểm · Places',
  countries: 'Quốc gia · Countries',
  // 12 chủ đề mới (Oxford 5000+)
  clothing: 'Quần áo · Clothing',
  education: 'Giáo dục · Education',
  jobs: 'Nghề nghiệp · Jobs',
  health: 'Sức khỏe · Health',
  technology: 'Công nghệ · Tech',
  business: 'Kinh doanh · Business',
  arts: 'Nghệ thuật · Arts',
  science: 'Khoa học · Science',
  'daily-life': 'Sinh hoạt · Daily Life',
  society: 'Xã hội · Society',
  environment: 'Môi trường · Environment',
  'core-b1-c1': 'Cốt lõi · Core B1–C1',
  // Nhóm màu / chủ đề tổng quát
  fruits: 'Trái cây · Fruits',
  body: 'Con người · Human',
  food: 'Ăn uống · Food',
  home: 'Nhà cửa · Home',
  transport: 'Giao thông · Transport',
  places: 'Địa điểm · Places',
  greeting: 'Giao tiếp · Greeting',
  color: 'Màu sắc · Colors',
  shape: 'Hình khối · Shapes',
  adjective: 'Tính từ · Adjectives',
  person: 'Con người · People',
  default: 'Từ vựng · Cowdi',
};

const SUBTOPIC_LABELS = {
  // Human
  'human-body': 'Cơ thể · Body Parts',
  'human-appearance': 'Ngoại hình · Appearance',
  'human-personality': 'Tính cách · Personality',
  'human-family': 'Gia đình · Family',
  'human-emotions': 'Cảm xúc · Emotions',
  'human-lifecycle': 'Vòng đời · Life Cycle',
  'human-more': 'Con người · Human',
  // Eating
  'eating-fruits': 'Trái cây · Fruits',
  'eating-vegetables': 'Rau củ · Vegetables',
  'eating-meat-seafood': 'Thịt & Hải sản · Meat',
  'eating-meals': 'Bữa ăn · Meals',
  'eating-cooking': 'Nấu ăn · Cooking',
  'eating-taste': 'Hương vị · Taste',
  'eating-more': 'Ăn uống · Eating',
  // Drinking
  'drinking-hot': 'Đồ uống nóng · Hot Drinks',
  'drinking-cold': 'Đồ uống lạnh · Cold Drinks',
  'drinking-dairy': 'Sữa & Chế phẩm · Dairy',
  'drinking-actions': 'Uống · Drinking',
  'drinking-more': 'Đồ uống · Drinks',
  // House
  'house-rooms': 'Các phòng · Rooms',
  'house-furniture': 'Nội thất · Furniture',
  'house-appliances': 'Thiết bị · Appliances',
  'house-chores': 'Việc nhà · Chores',
  'house-more': 'Nhà cửa · House',
  // Transportation
  'transport-vehicles': 'Phương tiện · Vehicles',
  'transport-road': 'Đường phố · Road',
  'transport-actions': 'Di chuyển · Travel',
  'transportation-more': 'Giao thông · Transport',
  // Love
  'love-feelings': 'Cảm xúc yêu · Feelings',
  'love-relationships': 'Mối quan hệ · Relations',
  'love-dating': 'Hẹn hò · Dating',
  'love-more': 'Tình cảm · Love',
  // Numbers
  'numbers-basic': 'Số cơ bản · Basic Numbers',
  'numbers-ordinal': 'Số thứ tự · Ordinal',
  'numbers-math': 'Toán học · Math',
  'numbers-more': 'Số đếm · Numbers',
  // Sports
  'sports-types': 'Môn thể thao · Sports',
  'sports-actions': 'Hoạt động · Sport Actions',
  'sports-more': 'Thể thao · Sports',
  // Holidays
  'holidays-types': 'Ngày lễ · Holidays',
  'holidays-activities': 'Hoạt động lễ · Activities',
  'holidays-more': 'Lễ hội · Holidays',
  // Animals
  'animals-pets': 'Thú cưng · Pets',
  'animals-wild': 'Động vật hoang dã · Wild',
  'animals-sea': 'Sinh vật biển · Sea',
  'animals-more': 'Động vật · Animals',
  // Nature
  'nature-weather': 'Thời tiết · Weather',
  'nature-landscape': 'Cảnh quan · Landscape',
  'nature-plants': 'Thực vật · Plants',
  'nature-more': 'Thiên nhiên · Nature',
  // Public Places
  'places-shopping': 'Mua sắm · Shopping',
  'places-services': 'Dịch vụ · Services',
  'places-entertainment': 'Giải trí · Entertainment',
  'public-places-more': 'Địa điểm · Places',
  // Countries
  'countries-asia': 'Châu Á · Asia',
  'countries-world': 'Thế giới · World',
  'countries-language': 'Ngôn ngữ · Languages',
  'countries-languages': 'Ngôn ngữ · Languages',
  'countries-more': 'Quốc gia · Countries',
  // Clothing
  'clothing-tops-bottoms': 'Áo & Quần · Tops & Bottoms',
  'clothing-shoes-accessories': 'Giày & Phụ kiện · Shoes',
  'clothing-fabrics-style': 'Chất liệu & Phong cách · Style',
  'clothing-shopping-fitting': 'Mua sắm & Thử đồ · Shopping',
  // Education
  'education-classroom': 'Lớp học · Classroom',
  'education-subjects': 'Môn học · Subjects',
  'education-exams-study': 'Thi cử & Ôn luyện · Exams',
  'education-campus': 'Đại học · Campus',
  // Jobs
  'jobs-professions': 'Nghề nghiệp · Professions',
  'jobs-office': 'Văn phòng · Office',
  'jobs-career': 'Sự nghiệp · Career',
  'jobs-work-skills': 'Kỹ năng · Work Skills',
  // Health
  'health-symptoms': 'Triệu chứng · Symptoms',
  'health-clinic': 'Khám chữa bệnh · Clinic',
  'health-fitness': 'Thể chất · Fitness',
  'health-mental-health': 'Tinh thần · Mental Health',
  // Technology
  'technology-devices': 'Thiết bị · Devices',
  'technology-internet': 'Mạng & Ứng dụng · Internet',
  'technology-ai-digital': 'AI & Số hóa · AI & Digital',
  'technology-security': 'Bảo mật · Security',
  // Business
  'business-money-banking': 'Tiền tệ · Banking',
  'business-marketing': 'Tiếp thị · Marketing',
  'business-management': 'Quản trị · Management',
  'business-economy': 'Kinh tế · Economy',
  // Arts
  'arts-music': 'Âm nhạc · Music',
  'arts-visual-art': 'Hội họa · Visual Art',
  'arts-cinema-books': 'Điện ảnh & Sách · Cinema',
  'arts-performing': 'Biểu diễn · Performing',
  // Science
  'science-physics-chem': 'Vật lý & Hóa học · Physics',
  'science-biology-lab': 'Sinh học · Biology & Lab',
  'science-space': 'Vũ trụ · Space',
  'science-innovation': 'Phát minh · Innovation',
  // Daily Life
  'daily-life-routine': 'Thói quen · Routine',
  'daily-life-hobbies': 'Sở thích · Hobbies',
  'daily-life-time-calendar': 'Thời gian · Time',
  'daily-life-etiquette': 'Phép lịch sự · Etiquette',
  // Society
  'society-community': 'Cộng đồng · Community',
  'society-law-justice': 'Pháp luật · Law',
  'society-media-news': 'Truyền thông · Media',
  'society-global-issues': 'Toàn cầu · Global Issues',
  // Environment
  'environment-climate': 'Khí hậu · Climate',
  'environment-green-energy': 'Năng lượng xanh · Energy',
  'environment-conservation': 'Bảo tồn · Conservation',
  'environment-disasters': 'Thiên tai · Disasters',
  // Core B1-C1
  'core-action-verbs': 'Động từ · Action Verbs',
  'core-thinking-feeling': 'Tư duy · Thinking',
  'core-adjectives': 'Tính từ · Adjectives',
  'core-phrasal-verbs': 'Cụm động từ · Phrasal Verbs',
};

/**
 * Ánh xạ id chủ đề / subtopic / category sang màu viền & nhãn thẻ Cowdi.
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

  const label =
    topicLabel ||
    SUBTOPIC_LABELS[sub] ||
    TOPIC_LABELS[top] ||
    TOPIC_LABELS[colorKey] ||
    TOPIC_LABELS.default;

  return {
    colorKey,
    color: CARD_TOPIC_COLORS[colorKey] || CARD_TOPIC_COLORS.default,
    label,
  };
}

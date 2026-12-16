#!/usr/bin/env node
// scripts/gen-ui-art-vertex.mjs
// Vẽ lại 92 ảnh UI (Đợt 1: 6 Mini Games + 15 Practice; Đợt 2: 58 Subtopics; Đợt 3: 13 Topic Icons)
// theo phong cách sách tranh màu nước pastel dịu mắt (001_hello & 002_please), bỏ viền sticker dày/bóng chói
// để tôn chữ và nghĩa tiếng Anh/Việt bên dưới. Hỗ trợ cả Sync đa vùng lẫn Batch API (-50%).

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const RAW_DIR = path.join(ROOT, 'image', 'ui-art-new');
const BACKUP_DIR = path.join(ROOT, 'image', 'backup-old-ui-art-2026-12-16');
const KEY_PATH = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(os.homedir(), '.config', 'cowdi-gcp-key.json');
const BUCKET = 'cowdi-card-517601';
const MODEL = 'gemini-2.5-flash-image';
const SYNC_LOCATIONS = ['us-east4', 'us-west1', 'us-east1', 'us-south1', 'europe-west4', 'europe-west1'];
const BATCH_LOCATION = 'us-central1';

const STYLE_REFS = [
  path.join(ROOT, 'public', 'cards', 'B01', '001_hello@sm.webp'),
  path.join(ROOT, 'public', 'cards', 'B01', '002_please@sm.webp'),
];

const BASE_STYLE_PORTRAIT =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker die-cut borders), calm low-saturation matte pastel watercolor children\'s storybook coloring, gentle rosy cheeks, subtle hand-drawn texture. Calm, understated visual hierarchy so it supports UI text underneath without overpowering it: NO glossy plastic shine, NO neon colors, NO sparkles/confetti/stars clutter. Clean airy vertical 3:4 portrait composition with ONE neat focal vignette centered with generous empty pastel paper margin around it, soft tiny oval ground shadow. Strictly NO text, NO letters, NO words, NO digits, NO numbers, NO frames, NO borders, NO watermark.';

const BASE_STYLE_ICON =
  'Match the EXACT art style of the attached reference images: delicate thin hand-drawn dark charcoal ink outlines (NEVER thick cartoon outlines, NEVER white sticker borders), calm low-saturation matte pastel watercolor children\'s storybook coloring, gentle rosy cheeks. Clean centered 1:1 square icon vignette with generous breathing room on a pure clean warm off-white paper background (#FFFFFF) so it blends seamlessly onto a light notebook page. NO glossy shine, NO sparkles, NO busy background, NO frame, NO circle border, NO text, NO letters, NO numbers, NO watermark.';

// ─── DANH SÁCH 92 ẢNH (3 ĐỢT) ────────────────────────────────────────────────
export const ITEMS = [
  // ═══ ĐỢT 1A: 6 MINI GAMES (3:4, 768×1024) ═════════════════════════════════
  {
    id: 'mg_cowdi_bat_tu',
    wave: 1,
    group: 'Mini Games',
    label: 'Cowdi Bất Tử',
    out: 'image/minigames/minigame_cowdi_bat_tu.webp',
    ratio: '3:4',
    bg: 'very soft lavender cream tint (#F6F3FC)',
    scene: 'A cheerful cute cream-and-brown baby cow (storybook Cowdi calf with a tiny golden bell collar) happily catching three blank pastel picture cards falling into a little woven basket, gentle joyful pose.',
  },
  {
    id: 'mg_ghep_cau',
    wave: 1,
    group: 'Mini Games',
    label: 'Ghép Câu',
    out: 'image/minigames/minigame_ghep_cau.webp',
    ratio: '3:4',
    bg: 'very soft sky-blue cream tint (#F2F7FC)',
    scene: 'A cute chibi child sitting cozily on the floor connecting three smooth pastel wooden puzzle pieces (blank pastel tiles, no letters) in a neat horizontal row with a satisfied smile.',
  },
  {
    id: 'mg_lat_the_nho',
    wave: 1,
    group: 'Mini Games',
    label: 'Lật Thẻ Nhớ',
    out: 'image/minigames/minigame_lat_the_nho.webp',
    ratio: '3:4',
    bg: 'very soft mint cream tint (#F2FAF6)',
    scene: 'A cute little pastel bunny turning over two matching blank storybook memory cards with tiny flower and cloud drawings on a cozy wooden desk, gentle curious expression.',
  },
  {
    id: 'mg_spelling_bee',
    wave: 1,
    group: 'Mini Games',
    label: 'Ong Đánh Vần',
    out: 'image/minigames/minigame_spelling_bee.webp',
    ratio: '3:4',
    bg: 'very soft warm honey-buttercream tint (#FFFBF0)',
    scene: 'A gentle cute pastel bumblebee wearing a tiny round scholar hat hovering softly beside a blooming daisy and a small open blank notebook, calm storybook charm.',
  },
  {
    id: 'mg_toc_do_anh_sang',
    wave: 1,
    group: 'Mini Games',
    label: 'Tốc Độ Ánh Sáng',
    out: 'image/minigames/minigame_toc_do_anh_sang.webp',
    ratio: '3:4',
    bg: 'very soft peach-cream tint (#FFF7F0)',
    scene: 'A cute chibi child in soft pastel sneakers jogging playfully beside a classic round pastel hourglass and a tiny gentle wind swirl, cheerful focused expression.',
  },
  {
    id: 'mg_xao_chu',
    wave: 1,
    group: 'Mini Games',
    label: 'Xáo Chữ',
    out: 'image/minigames/minigame_xao_chu.webp',
    ratio: '3:4',
    bg: 'very soft rose-cream tint (#FDF4F7)',
    scene: 'A cute little pastel fox neatly arranging four blank pastel wooden cube tiles (smooth blank pastel cubes with NO letters) on a small wooden tray with a thoughtful smile.',
  },

  // ═══ ĐỢT 1B: 15 PRACTICE / REVIEW (3:4, 768×1024) ═════════════════════════
  {
    id: 'pr_doan_nghia',
    wave: 1,
    group: 'Luyện tập',
    label: 'Đoán nghĩa',
    out: 'image/practice/doan_nghia.webp',
    ratio: '3:4',
    bg: 'very soft apricot cream tint (#FFF8F1)',
    scene: 'A gentle cute pastel orange fox holding a small wooden magnifying glass looking curiously at a blank cream flashcard, with a tiny soft pastel lightbulb floating gently in a small thought cloud above.',
  },
  {
    id: 'pr_doc_to',
    wave: 1,
    group: 'Luyện tập',
    label: 'Đọc to',
    out: 'image/practice/doc_to.webp',
    ratio: '3:4',
    bg: 'very soft sky cream tint (#F3F8FD)',
    scene: 'A cute chibi child holding an open storybook with both hands reading aloud happily, with two tiny soft pastel musical sound waves curving gently from them.',
  },
  {
    id: 'pr_dung_sai',
    wave: 1,
    group: 'Luyện tập',
    label: 'Đúng / Sai',
    out: 'image/practice/dung_sai.webp',
    ratio: '3:4',
    bg: 'very soft sage cream tint (#F4FAF4)',
    scene: 'A cute chibi child smiling gently while holding a soft pastel mint round paddle with a simple checkmark symbol in one hand and a soft pastel coral round paddle with a simple cross symbol in the other hand.',
  },
  {
    id: 'pr_ghep_chu',
    wave: 1,
    group: 'Luyện tập',
    label: 'Ghép chữ',
    out: 'image/practice/ghep_chu.webp',
    ratio: '3:4',
    bg: 'very soft lavender cream tint (#F7F4FC)',
    scene: 'A cute chibi child placing a smooth blank pastel wooden block into a neat row of blank pastel blocks on a small study desk, gentle focused smile.',
  },
  {
    id: 'pr_hoan_thanh_cau',
    wave: 1,
    group: 'Luyện tập',
    label: 'Hoàn thành câu',
    out: 'image/practice/hoan_thanh_cau.webp',
    ratio: '3:4',
    bg: 'very soft warm cream tint (#FCF9F2)',
    scene: 'A cute chibi child holding a pastel wooden pencil gently filling a blank soft paper card resting on a wooden clipboard, calm cozy study mood.',
  },
  {
    id: 'pr_nghe_cau',
    wave: 1,
    group: 'Luyện tập',
    label: 'Nghe câu (Chép chính tả)',
    out: 'image/practice/nghe_cau.webp',
    ratio: '3:4',
    bg: 'very soft powder blue cream tint (#F2F7FB)',
    scene: 'A cute chibi child wearing cozy soft pastel headphones while writing neatly in an open blank notebook with a wooden pencil at a tiny desk.',
  },
  {
    id: 'pr_ngu_phap',
    wave: 1,
    group: 'Luyện tập',
    label: 'Ngữ pháp',
    out: 'image/practice/ngu_phap.webp',
    ratio: '3:4',
    bg: 'very soft mint-blue cream tint (#F2F9F8)',
    scene: 'A neat stack of three pastel clothbound books with a small bookmark ribbon, a wooden ruler, and a tiny pastel potted succulent resting calmly beside them.',
  },
  {
    id: 'pr_noi_cap',
    wave: 1,
    group: 'Luyện tập',
    label: 'Nối cặp',
    out: 'image/practice/noi_cap.webp',
    ratio: '3:4',
    bg: 'very soft blush cream tint (#FDF5F7)',
    scene: 'Two cute small pastel picture cards (one showing a tiny sun, one showing a tiny cloud) linked gently by a soft curved pastel ribbon thread on a tidy desk.',
  },
  {
    id: 'pr_noi_cau',
    wave: 1,
    group: 'Luyện tập',
    label: 'Nói câu',
    out: 'image/practice/noi_cau.webp',
    ratio: '3:4',
    bg: 'very soft buttercream tint (#FFFBF1)',
    scene: 'A cheerful cute chibi child speaking softly into a vintage pastel desktop microphone with a gentle blank speech cloud beside them, warm friendly expression.',
  },
  {
    id: 'pr_phan_xa_noi',
    wave: 1,
    group: 'Luyện tập',
    label: 'Phản xạ nói',
    out: 'image/practice/phan_xa_noi.webp',
    ratio: '3:4',
    bg: 'very soft peach cream tint (#FFF7F2)',
    scene: 'A cute little cream-and-brown baby cow (storybook calf) wearing a tiny pastel neckerchief speaking happily beside a small classic pastel stopwatch, calm upbeat charm.',
  },
  {
    id: 'pr_nghe_hieu',
    wave: 1,
    group: 'Luyện tập',
    label: 'Nghe hiểu',
    out: 'image/practice/practice_nghe_hieu.webp',
    ratio: '3:4',
    bg: 'very soft periwinkle cream tint (#F3F6FC)',
    scene: 'A cute pastel bunny wearing big soft pastel headphones listening peacefully with eyes gently closed and a tiny musical note floating nearby.',
  },
  {
    id: 'pr_tong_hop',
    wave: 1,
    group: 'Luyện tập',
    label: 'Tổng hợp',
    out: 'image/practice/tong_hop.webp',
    ratio: '3:4',
    bg: 'very soft warm linen cream tint (#FAF7F1)',
    scene: 'A charming cozy study bundle: an open blank storybook, a tiny pastel globe, a wooden pencil cup, and a soft pastel headphones resting neatly together.',
  },
  {
    id: 'pr_tu_dien',
    wave: 1,
    group: 'Luyện tập',
    label: 'Từ vựng / Từ điển',
    out: 'image/practice/tu_dien.webp',
    ratio: '3:4',
    bg: 'very soft seafoam cream tint (#F2FAF7)',
    scene: 'A charming open hardcover picture dictionary with pastel colored page tabs and a little wooden magnifying glass resting gently across the blank pages.',
  },
  {
    id: 'pr_viet_cau',
    wave: 1,
    group: 'Luyện tập',
    label: 'Viết câu',
    out: 'image/practice/viet_cau.webp',
    ratio: '3:4',
    bg: 'very soft rose-beige cream tint (#FCF6F4)',
    scene: 'A cozy wooden fountain pen and a pastel feather quill resting neatly on a cream stationery notepad beside a tiny pastel ink bottle.',
  },
  {
    id: 'pr_xap_xep_cau',
    wave: 1,
    group: 'Luyện tập',
    label: 'Sắp xếp câu',
    out: 'image/practice/xap_xep_cau.webp',
    ratio: '3:4',
    bg: 'very soft mist-blue cream tint (#F3F7FA)',
    scene: 'Four neat pastel paper index cards (smooth blank cards with NO text) arranged in ascending order like little stepping stones with a tiny pastel paper airplane gliding gently above.',
  },
  // ═══ ĐỢT 4: 6 ẢNH TÁCH TRÙNG CHO PRACTICE PAGE (3:4, 768×1024) ════════════
  {
    id: 'pr_listen_pick',
    wave: 4,
    group: 'Luyện tập (Tách trùng)',
    label: 'Nghe chọn từ (Listen Pick)',
    out: 'image/practice/listen_pick.webp',
    ratio: '3:4',
    bg: 'very soft periwinkle cream tint (#F4F5FC)',
    scene: 'A cute little pastel teddy bear wearing soft pastel headphones happily pointing a paw toward one of three small blank picture cards laid neatly on a cozy wooden desk.',
  },
  {
    id: 'pr_dien_tu',
    wave: 4,
    group: 'Luyện tập (Tách trùng)',
    label: 'Điền từ (Fill In)',
    out: 'image/practice/dien_tu.webp',
    ratio: '3:4',
    bg: 'very soft lavender cream tint (#F7F4FC)',
    scene: 'A neat cream paper worksheet with a soft pastel blank rectangular box drawn on it, a wooden pastel pencil, and a tiny pink eraser resting calmly on a light wooden desk.',
  },
  {
    id: 'pr_listen_sentence',
    wave: 4,
    group: 'Luyện tập (Tách trùng)',
    label: 'Nghe câu (Listen Sentence)',
    out: 'image/practice/listen_sentence.webp',
    ratio: '3:4',
    bg: 'very soft sky-blue cream tint (#F2F8FC)',
    scene: 'A charming vintage pastel wooden desk speaker emitting two soft curved musical notes beside an open blank storybook and a tiny cup of warm tea.',
  },
  {
    id: 'pr_speed_round',
    wave: 4,
    group: 'Luyện tập (Tách trùng)',
    label: 'Vòng tốc độ (Speed Round)',
    out: 'image/practice/speed_round.webp',
    ratio: '3:4',
    bg: 'very soft peach-cream tint (#FFF7F1)',
    scene: 'A cute vintage pastel brass stopwatch with two tiny soft white storybook wings fluttering gently beside a small soft wind swirl, calm airy composition.',
  },
  {
    id: 'pr_context_clue',
    wave: 4,
    group: 'Luyện tập (Tách trùng)',
    label: 'Đoán theo ngữ cảnh (Context Clue)',
    out: 'image/practice/context_clue.webp',
    ratio: '3:4',
    bg: 'very soft warm honey-cream tint (#FFFBF0)',
    scene: 'A cozy open storybook on a wooden table lit gently by a small warm pastel desk lamp, with a tiny soft bookmark ribbon and a miniature potted plant beside it.',
  },
  {
    id: 'pr_speak_word',
    wave: 4,
    group: 'Luyện tập (Tách trùng)',
    label: 'Đọc từ (Speak Word)',
    out: 'image/practice/speak_word.webp',
    ratio: '3:4',
    bg: 'very soft seafoam-sky cream tint (#F2FAF9)',
    scene: 'A cute chibi child holding up a single small blank pastel flashcard with a friendly smile while speaking softly, with one tiny curved musical sound wave floating nearby.',
  },

  // ═══ ĐỢT 3: 13 TOPIC HEADER ICONS (1:1, 512×512) ══════════════════════════
  {
    id: 'icon_human',
    wave: 3,
    group: 'Topic Icons',
    label: 'Human Icon',
    out: 'image/subtopics/human/icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A cute chibi child with a warm curious smile holding a small wooden magnifying glass up to one eye, wearing a soft pastel coral-red striped shirt, head-and-shoulders storybook vignette.',
  },
  {
    id: 'icon_eating',
    wave: 3,
    group: 'Topic Icons',
    label: 'Eating Icon',
    out: 'image/icons/eating-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A charming storybook plate with a golden croissant, a crisp red apple, and a neat little wooden fork and spoon beside it.',
  },
  {
    id: 'icon_drinking',
    wave: 3,
    group: 'Topic Icons',
    label: 'Drinking Icon',
    out: 'image/icons/drinking-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A cozy pastel ceramic cup of warm cocoa with a tiny gentle steam curl beside a small glass of orange juice with a pastel striped straw.',
  },
  {
    id: 'icon_house',
    wave: 3,
    group: 'Topic Icons',
    label: 'House Icon',
    out: 'image/icons/house-icon.webp',
    mirrors: ['image/art/house.webp'],
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A tiny cozy pastel storybook cottage with a warm terracotta roof, arched wooden door, and a small potted flower by the doorstep.',
  },
  {
    id: 'icon_transportation',
    wave: 3,
    group: 'Topic Icons',
    label: 'Transportation Icon',
    out: 'image/icons/transportation-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A cute little pastel yellow toy bus and a tiny mint-blue bicycle parked side by side in a neat storybook vignette.',
  },
  {
    id: 'icon_love',
    wave: 3,
    group: 'Topic Icons',
    label: 'Love Icon',
    out: 'image/icons/love-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A soft pastel pink folded love letter envelope sealed with a tiny rosy paper heart and a small sprig of chamomile.',
  },
  {
    id: 'icon_numbers',
    wave: 3,
    group: 'Topic Icons',
    label: 'Numbers Icon',
    out: 'image/icons/numbers-icon.webp',
    mirrors: ['image/art/numbers.webp'],
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A charming miniature wooden abacus with soft pastel beads leaning gently against two blank pastel wooden toy blocks.',
  },
  {
    id: 'icon_sports',
    wave: 3,
    group: 'Topic Icons',
    label: 'Sports Icon',
    out: 'image/icons/sports-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A classic pastel soccer ball resting neatly beside a wooden badminton racket and a tiny white shuttlecock.',
  },
  {
    id: 'icon_holidays',
    wave: 3,
    group: 'Topic Icons',
    label: 'Holidays Icon',
    out: 'image/icons/holidays-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A neatly wrapped pastel gift box tied with a soft ribbon bow next to a warm glowing paper lantern.',
  },
  {
    id: 'icon_animals',
    wave: 3,
    group: 'Topic Icons',
    label: 'Animals Icon',
    out: 'image/icons/animals-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A cute little cream-and-brown baby cow (storybook calf) sitting happily beside a tiny fluffy white bunny.',
  },
  {
    id: 'icon_nature',
    wave: 3,
    group: 'Topic Icons',
    label: 'Nature Icon',
    out: 'image/icons/nature-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A round leafy pastel green storybook tree on a tiny mossy mound with a soft white cloud and warm pastel sun above.',
  },
  {
    id: 'icon_public_places',
    wave: 3,
    group: 'Topic Icons',
    label: 'Public Places Icon',
    out: 'image/icons/public-places-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A charming miniature pastel library building with an arched door beside a classic warm streetlamp.',
  },
  {
    id: 'icon_countries',
    wave: 3,
    group: 'Topic Icons',
    label: 'Countries Icon',
    out: 'image/icons/countries-icon.webp',
    ratio: '1:1',
    bg: 'pure clean warm white (#FFFFFF)',
    scene: 'A vintage pastel desk globe on a warm wooden stand beside a miniature brass compass.',
  },

  // ═══ ĐỢT 2: 58 SUBTOPICS (3:4, 768×1024) ══════════════════════════════════
  // --- HUMAN (7) ---
  {
    id: 'st_human_body',
    wave: 2,
    group: 'Subtopics: Human',
    label: 'Body Parts',
    out: 'image/subtopics/human/body.webp',
    mirrors: ['image/art/human_body.webp'],
    ratio: '3:4',
    bg: 'very soft peach-cream tint (#FFF6F0)',
    scene: 'A cheerful cute chibi child in a pastel t-shirt gently pointing to their own rosy cheek with one hand and waving with the other, full-body storybook pose on a tiny soft shadow.',
  },
  {
    id: 'st_human_appearance',
    wave: 2,
    group: 'Subtopics: Human',
    label: 'Appearance',
    out: 'image/subtopics/human/appearance.webp',
    ratio: '3:4',
    bg: 'very soft rose-cream tint (#FDF4F7)',
    scene: 'A cute chibi girl with a soft pastel bow in her hair smiling gently into a vintage oval wooden hand mirror, with a small pastel mint comb resting neatly beside it.',
  },
  {
    id: 'st_human_personality',
    wave: 2,
    group: 'Subtopics: Human',
    label: 'Personality',
    out: 'image/subtopics/human/personality.webp',
    ratio: '3:4',
    bg: 'very soft lavender cream tint (#F7F4FC)',
    scene: 'Two gentle pastel storybook theater masks (one warm butter-yellow smiling, one soft periwinkle calm and shy) tied together with a simple soft pastel ribbon.',
  },
  {
    id: 'st_human_family',
    wave: 2,
    group: 'Subtopics: Human',
    label: 'Family',
    out: 'image/subtopics/human/family.webp',
    mirrors: ['image/art/human_family.webp'],
    ratio: '3:4',
    bg: 'very soft warm cream tint (#FCF8F2)',
    scene: 'A loving pastel storybook family (parents holding hands with a little boy and little girl) standing cozily together with gentle warm smiles.',
  },
  {
    id: 'st_human_emotions',
    wave: 2,
    group: 'Subtopics: Human',
    label: 'Emotions',
    out: 'image/subtopics/human/emotions.webp',
    mirrors: ['image/art/human_emotions.webp'],
    ratio: '3:4',
    bg: 'very soft buttercream tint (#FFFBF0)',
    scene: 'Three tiny cute chibi cloud-friends floating gently together showing calm storybook expressions: one sunny happy smile, one soft sleepy blush, one tiny surprised gasp.',
  },
  {
    id: 'st_human_lifecycle',
    wave: 2,
    group: 'Subtopics: Human',
    label: 'Life Cycle',
    out: 'image/subtopics/human/lifecycle.webp',
    ratio: '3:4',
    bg: 'very soft sage cream tint (#F4FAF4)',
    scene: 'A gentle storybook vignette showing a tiny baby in a pastel blanket, a cheerful school child with a small backpack, and a kind smiling grandparent with glasses standing warmly together.',
  },
  {
    id: 'st_human_more',
    wave: 2,
    group: 'Subtopics: Human',
    label: 'Human More',
    out: 'image/subtopics/human/more.webp',
    ratio: '3:4',
    bg: 'very soft sky cream tint (#F2F7FC)',
    scene: 'Two cute chibi friends in cozy everyday pastel outfits waving hello to each other beside a small blooming potted plant.',
  },

  // --- EATING (7) ---
  {
    id: 'st_eating_fruits',
    wave: 2,
    group: 'Subtopics: Eating',
    label: 'Fruits',
    out: 'image/subtopics/eating/fruits.webp',
    ratio: '3:4',
    bg: 'very soft peach-cream tint (#FFF8F1)',
    scene: 'A charming little woven basket filled neatly with pastel watercolor fruits: a crisp red apple, a bunch of purple grapes, a golden banana, and two strawberries.',
  },
  {
    id: 'st_eating_vegetables',
    wave: 2,
    group: 'Subtopics: Eating',
    label: 'Vegetables',
    out: 'image/subtopics/eating/vegetables.webp',
    ratio: '3:4',
    bg: 'very soft meadow cream tint (#F4FAF3)',
    scene: 'A cozy wooden crate holding fresh pastel storybook vegetables: a bright carrot with leafy greens, a round red tomato, a head of broccoli, and a sweet bell pepper.',
  },
  {
    id: 'st_eating_meat_seafood',
    wave: 2,
    group: 'Subtopics: Eating',
    label: 'Meat & Seafood',
    out: 'image/subtopics/eating/meat_seafood.webp',
    ratio: '3:4',
    bg: 'very soft linen cream tint (#FCF7F3)',
    scene: 'A neat pastel ceramic dinner plate holding a grilled salmon fillet with a lemon slice, a small cooked shrimp, and a sprig of green herbs.',
  },
  {
    id: 'st_eating_meals',
    wave: 2,
    group: 'Subtopics: Eating',
    label: 'Meals',
    out: 'image/subtopics/eating/meals.webp',
    ratio: '3:4',
    bg: 'very soft buttercream tint (#FFFBF0)',
    scene: 'A cozy wooden breakfast tray with a bowl of warm soup, a neat sandwich, a small sunny-side-up egg on toast, and a folded linen napkin.',
  },
  {
    id: 'st_eating_cooking',
    wave: 2,
    group: 'Subtopics: Eating',
    label: 'Cooking',
    out: 'image/subtopics/eating/cooking.webp',
    ratio: '3:4',
    bg: 'very soft apricot cream tint (#FFF7F0)',
    scene: 'A cute chibi child wearing a soft pastel apron and tiny chef hat gently stirring a pastel enamel cooking pot with a wooden spoon.',
  },
  {
    id: 'st_eating_taste',
    wave: 2,
    group: 'Subtopics: Eating',
    label: 'Taste & Flavor',
    out: 'image/subtopics/eating/taste.webp',
    ratio: '3:4',
    bg: 'very soft blush cream tint (#FDF5F6)',
    scene: 'A neat storybook still life of flavor symbols: a little honey jar with a wooden dipper, a yellow lemon wedge, a tiny red chili pepper, and a pastel ceramic salt shaker.',
  },
  {
    id: 'st_eating_more',
    wave: 2,
    group: 'Subtopics: Eating',
    label: 'Eating More',
    out: 'image/subtopics/eating/more.webp',
    ratio: '3:4',
    bg: 'very soft warm cream tint (#FAF6F0)',
    scene: 'A charming pastel picnic cloth folded neatly with a wooden cutting board, a tiny teacup, a cupcake, and a small loaf of bread.',
  },

  // --- DRINKING (5) ---
  {
    id: 'st_drinking_hot',
    wave: 2,
    group: 'Subtopics: Drinking',
    label: 'Hot Drinks',
    out: 'image/subtopics/drinking/hot.webp',
    ratio: '3:4',
    bg: 'very soft milk-tea cream tint (#FAF5F0)',
    scene: 'A cozy pastel ceramic teapot pouring warm tea into a matching teacup on a saucer, with a soft tiny curl of steam rising gently.',
  },
  {
    id: 'st_drinking_cold',
    wave: 2,
    group: 'Subtopics: Drinking',
    label: 'Cold Drinks',
    out: 'image/subtopics/drinking/cold.webp',
    ratio: '3:4',
    bg: 'very soft ice-sky cream tint (#F2F8FC)',
    scene: 'A tall clear glass of fresh pastel lemonade with ice cubes, a lemon slice on the rim, a striped paper straw, and a tiny mint leaf.',
  },
  {
    id: 'st_drinking_dairy',
    wave: 2,
    group: 'Subtopics: Drinking',
    label: 'Dairy & Milk',
    out: 'image/subtopics/drinking/dairy.webp',
    ratio: '3:4',
    bg: 'very soft cream-white tint (#FAF9F4)',
    scene: 'A vintage glass milk bottle with a pastel blue cap standing beside a small glass of fresh white milk and a tiny ceramic bowl of yogurt.',
  },
  {
    id: 'st_drinking_actions',
    wave: 2,
    group: 'Subtopics: Drinking',
    label: 'Drinking Actions',
    out: 'image/subtopics/drinking/actions.webp',
    ratio: '3:4',
    bg: 'very soft peach-cream tint (#FFF7F2)',
    scene: 'A cute chibi child smiling cozily while sipping warm cocoa from a pastel mug with both hands.',
  },
  {
    id: 'st_drinking_more',
    wave: 2,
    group: 'Subtopics: Drinking',
    label: 'Drinking More',
    out: 'image/subtopics/drinking/more.webp',
    ratio: '3:4',
    bg: 'very soft mint cream tint (#F3FAF7)',
    scene: 'A cute pastel thermos flask, a small glass of berry smoothie with a straw, and a little wooden coaster arranged neatly together.',
  },

  // --- HOUSE (5) ---
  {
    id: 'st_house_rooms',
    wave: 2,
    group: 'Subtopics: House',
    label: 'Rooms',
    out: 'image/subtopics/house/rooms.webp',
    mirrors: ['image/art/house_rooms.webp'],
    ratio: '3:4',
    bg: 'very soft blush cream tint (#FDF6F5)',
    scene: 'A cozy miniature dollhouse cutaway showing a tiny sunlit living room with a pastel sofa, a framed landscape picture, a floor lamp, and a small rug.',
  },
  {
    id: 'st_house_furniture',
    wave: 2,
    group: 'Subtopics: House',
    label: 'Furniture',
    out: 'image/subtopics/house/furniture.webp',
    mirrors: ['image/art/house_furniture.webp'],
    ratio: '3:4',
    bg: 'very soft warm oak cream tint (#FAF6F1)',
    scene: 'A charming pastel armchair with a soft throw pillow beside a small wooden bookshelf and a warm table lamp.',
  },
  {
    id: 'st_house_appliances',
    wave: 2,
    group: 'Subtopics: House',
    label: 'Appliances',
    out: 'image/subtopics/house/appliances.webp',
    ratio: '3:4',
    bg: 'very soft cool mist cream tint (#F4F7FA)',
    scene: 'A cute vintage pastel mint toaster, a round pastel kettle, and a miniature pastel table fan arranged neatly on a clean counter vignette.',
  },
  {
    id: 'st_house_chores',
    wave: 2,
    group: 'Subtopics: House',
    label: 'Chores',
    out: 'image/subtopics/house/chores.webp',
    ratio: '3:4',
    bg: 'very soft sage cream tint (#F4FAF5)',
    scene: 'A cheerful cute chibi child wearing a soft pastel apron sweeping neatly with a small wooden broom beside a tidy laundry basket.',
  },
  {
    id: 'st_house_more',
    wave: 2,
    group: 'Subtopics: House',
    label: 'House More',
    out: 'image/subtopics/house/more.webp',
    ratio: '3:4',
    bg: 'very soft buttercream tint (#FCF9F2)',
    scene: 'A cozy wooden front porch doorstep with a small watering can, a potted lavender plant, and a cute brass house key hanging on a hook.',
  },

  // --- ANIMALS (4) ---
  {
    id: 'st_animals_pets',
    wave: 2,
    group: 'Subtopics: Animals',
    label: 'Pets',
    out: 'image/subtopics/animals/pets.webp',
    ratio: '3:4',
    bg: 'very soft warm cream tint (#FCF8F2)',
    scene: 'A friendly little golden puppy and a soft calico kitten sitting cozily side by side on a small pastel cushion.',
  },
  {
    id: 'st_animals_wild',
    wave: 2,
    group: 'Subtopics: Animals',
    label: 'Wild Animals',
    out: 'image/subtopics/animals/wild.webp',
    ratio: '3:4',
    bg: 'very soft meadow cream tint (#F5FAF2)',
    scene: 'A gentle cute pastel baby elephant and a tiny smiling giraffe standing together on a small tuft of soft grass.',
  },
  {
    id: 'st_animals_sea',
    wave: 2,
    group: 'Subtopics: Animals',
    label: 'Sea Creatures',
    out: 'image/subtopics/animals/sea.webp',
    ratio: '3:4',
    bg: 'very soft ocean-mist cream tint (#F1F9FC)',
    scene: 'A peaceful cute pastel blue whale swimming gently alongside a tiny orange clownfish and a small sea turtle with two tiny soft bubbles.',
  },
  {
    id: 'st_animals_more',
    wave: 2,
    group: 'Subtopics: Animals',
    label: 'Animals More',
    out: 'image/subtopics/animals/more.webp',
    ratio: '3:4',
    bg: 'very soft sage-cream tint (#F4FAF4)',
    scene: 'A cute little hedgehog, a tiny yellow songbird perched on a twig, and a gentle pastel butterfly in a calm woodland vignette.',
  },

  // --- COUNTRIES (4) ---
  {
    id: 'st_countries_asia',
    wave: 2,
    group: 'Subtopics: Countries',
    label: 'Asia',
    out: 'image/subtopics/countries/asia.webp',
    ratio: '3:4',
    bg: 'very soft blush-cream tint (#FDF6F5)',
    scene: 'A serene pastel storybook miniature of a classic curved-roof pagoda beside a blooming pink cherry blossom branch and a tiny paper lantern.',
  },
  {
    id: 'st_countries_world',
    wave: 2,
    group: 'Subtopics: Countries',
    label: 'World',
    out: 'image/subtopics/countries/world.webp',
    ratio: '3:4',
    bg: 'very soft sky-cream tint (#F2F8FD)',
    scene: 'A charming pastel watercolor Earth globe resting gently on a wooden stand with a tiny paper airplane circling softly above.',
  },
  {
    id: 'st_countries_languages',
    wave: 2,
    group: 'Subtopics: Countries',
    label: 'Languages',
    out: 'image/subtopics/countries/languages.webp',
    ratio: '3:4',
    bg: 'very soft lavender cream tint (#F6F5FC)',
    scene: 'Two cute chibi children from different cultures smiling and waving warmly to each other with two soft blank pastel speech bubbles floating gently between them.',
  },
  {
    id: 'st_countries_more',
    wave: 2,
    group: 'Subtopics: Countries',
    label: 'Countries More',
    out: 'image/subtopics/countries/more.webp',
    ratio: '3:4',
    bg: 'very soft warm sand cream tint (#FAF7F1)',
    scene: 'A cozy vintage pastel leather suitcase with blank luggage tags, a folded paper map, and a tiny wooden compass.',
  },

  // --- LOVE (4) ---
  {
    id: 'st_love_feelings',
    wave: 2,
    group: 'Subtopics: Love',
    label: 'Feelings',
    out: 'image/subtopics/love/feelings.webp',
    ratio: '3:4',
    bg: 'very soft rose-petal cream tint (#FFF5F8)',
    scene: 'A cute chibi child holding a soft pastel pink paper heart close to their chest with a gentle warm smile and rosy cheeks.',
  },
  {
    id: 'st_love_relationships',
    wave: 2,
    group: 'Subtopics: Love',
    label: 'Relationships',
    out: 'image/subtopics/love/relationships.webp',
    ratio: '3:4',
    bg: 'very soft peach-blush cream tint (#FDF6F4)',
    scene: 'Two cute chibi friends walking side by side holding hands under a single soft pastel umbrella with warm gentle smiles.',
  },
  {
    id: 'st_love_dating',
    wave: 2,
    group: 'Subtopics: Love',
    label: 'Dating',
    out: 'image/subtopics/love/dating.webp',
    ratio: '3:4',
    bg: 'very soft blush cream tint (#FFF6F8)',
    scene: 'A cozy storybook picnic for two: a small woven basket, two pastel teacups, and a tiny bouquet of soft pink tulips on a checkered pastel blanket.',
  },
  {
    id: 'st_love_more',
    wave: 2,
    group: 'Subtopics: Love',
    label: 'Love More',
    out: 'image/subtopics/love/more.webp',
    ratio: '3:4',
    bg: 'very soft lavender-rose cream tint (#FAF4F8)',
    scene: 'A neatly tied pastel bouquet of daisies and roses beside a cream envelope sealed with a tiny soft pink heart.',
  },

  // --- NATURE (4) ---
  {
    id: 'st_nature_weather',
    wave: 2,
    group: 'Subtopics: Nature',
    label: 'Weather',
    out: 'image/subtopics/nature/weather.webp',
    ratio: '3:4',
    bg: 'very soft sky-mist cream tint (#F2F8FC)',
    scene: 'A peaceful storybook weather vignette: a warm pastel sun peeking softly behind a fluffy white cloud with a gentle pastel rainbow arc and three tiny raindrops.',
  },
  {
    id: 'st_nature_landscape',
    wave: 2,
    group: 'Subtopics: Nature',
    label: 'Landscape',
    out: 'image/subtopics/nature/landscape.webp',
    ratio: '3:4',
    bg: 'very soft seafoam cream tint (#F2FAF8)',
    scene: 'A serene miniature storybook landscape: soft rolling pastel green hills, a gentle snow-capped mountain peak in the distance, and a winding blue river.',
  },
  {
    id: 'st_nature_plants',
    wave: 2,
    group: 'Subtopics: Nature',
    label: 'Plants',
    out: 'image/subtopics/nature/plants.webp',
    ratio: '3:4',
    bg: 'very soft meadow cream tint (#F4FAF3)',
    scene: 'A charming trio of pastel botanicals: a blooming sunflower, a small potted fern, and a tiny green sprout with two leaves in soft terracotta pots.',
  },
  {
    id: 'st_nature_more',
    wave: 2,
    group: 'Subtopics: Nature',
    label: 'Nature More',
    out: 'image/subtopics/nature/more.webp',
    ratio: '3:4',
    bg: 'very soft sage-cream tint (#F3F9F5)',
    scene: 'A peaceful mossy wooden log with two tiny red-capped storybook mushrooms, a small pinecone, and a curled fern leaf.',
  },

  // --- NUMBERS (4) ---
  {
    id: 'st_numbers_basic',
    wave: 2,
    group: 'Subtopics: Numbers',
    label: 'Basic Numbers',
    out: 'image/subtopics/numbers/basic.webp',
    ratio: '3:4',
    bg: 'very soft lavender cream tint (#F7F5FC)',
    scene: 'Three neat pastel wooden counting blocks stacked in a little pyramid beside a tiny wooden abacus with colorful pastel beads (blank smooth blocks, NO digits or text).',
  },
  {
    id: 'st_numbers_ordinal',
    wave: 2,
    group: 'Subtopics: Numbers',
    label: 'Ordinal Numbers',
    out: 'image/subtopics/numbers/ordinal.webp',
    ratio: '3:4',
    bg: 'very soft buttercream tint (#FFFBF0)',
    scene: 'A charming pastel three-step wooden podium with a tiny golden star medal resting gently on the top step and a small potted flower beside it (NO numbers on the podium).',
  },
  {
    id: 'st_numbers_math',
    wave: 2,
    group: 'Subtopics: Numbers',
    label: 'Math',
    out: 'image/subtopics/numbers/math.webp',
    ratio: '3:4',
    bg: 'very soft sky-blue cream tint (#F2F7FC)',
    scene: 'A cute pastel wooden balance scale holding two small smooth pastel pebbles evenly, beside a wooden triangle ruler and a blank notebook.',
  },
  {
    id: 'st_numbers_more',
    wave: 2,
    group: 'Subtopics: Numbers',
    label: 'Numbers More',
    out: 'image/subtopics/numbers/more.webp',
    ratio: '3:4',
    bg: 'very soft mint cream tint (#F3FAF6)',
    scene: 'A cute vintage pastel alarm clock (with simple hands and blank dial, NO digits) resting neatly beside a tiny pastel hourglass and a blank desk calendar.',
  },

  // --- PUBLIC PLACES (4) ---
  {
    id: 'st_places_shopping',
    wave: 2,
    group: 'Subtopics: Public Places',
    label: 'Shopping',
    out: 'image/subtopics/public-places/shopping.webp',
    ratio: '3:4',
    bg: 'very soft peach-cream tint (#FFF7F2)',
    scene: 'A charming miniature pastel bakery shopfront with a striped awning, a small window display of bread, and a little woven shopping basket outside.',
  },
  {
    id: 'st_places_services',
    wave: 2,
    group: 'Subtopics: Public Places',
    label: 'Services',
    out: 'image/subtopics/public-places/services.webp',
    ratio: '3:4',
    bg: 'very soft slate-blue cream tint (#F3F7FA)',
    scene: 'A tidy miniature pastel town post office building with a tiny red-coral mailbox and a potted shrub beside the entrance (NO text signs).',
  },
  {
    id: 'st_places_entertainment',
    wave: 2,
    group: 'Subtopics: Public Places',
    label: 'Entertainment',
    out: 'image/subtopics/public-places/entertainment.webp',
    ratio: '3:4',
    bg: 'very soft lavender cream tint (#F7F4FC)',
    scene: 'A whimsical pastel miniature Ferris wheel rising gently behind two tiny leafy park trees and a small wooden park bench.',
  },
  {
    id: 'st_places_more',
    wave: 2,
    group: 'Subtopics: Public Places',
    label: 'Public Places More',
    out: 'image/subtopics/public-places/more.webp',
    ratio: '3:4',
    bg: 'very soft sage cream tint (#F4FAF5)',
    scene: 'A peaceful little town park corner with a wooden bench, a classic warm streetlamp, a stone pathway, and a leafy shade tree.',
  },

  // --- TRANSPORTATION (4) ---
  {
    id: 'st_trans_vehicles',
    wave: 2,
    group: 'Subtopics: Transportation',
    label: 'Vehicles',
    out: 'image/subtopics/transportation/vehicles.webp',
    ratio: '3:4',
    bg: 'very soft mist-blue cream tint (#F3F7FA)',
    scene: 'A cute pastel mint sedan car and a cheerful little pastel yellow scooter parked neatly side by side on a small soft shadow.',
  },
  {
    id: 'st_trans_road',
    wave: 2,
    group: 'Subtopics: Transportation',
    label: 'On the Road',
    out: 'image/subtopics/transportation/road.webp',
    ratio: '3:4',
    bg: 'very soft warm gray cream tint (#F6F7F8)',
    scene: 'A charming miniature storybook cobblestone street corner with a classic three-color pastel traffic light, a small crosswalk, and a leafy roadside tree.',
  },
  {
    id: 'st_trans_actions',
    wave: 2,
    group: 'Subtopics: Transportation',
    label: 'Travel Actions',
    out: 'image/subtopics/transportation/actions.webp',
    ratio: '3:4',
    bg: 'very soft sky-cream tint (#F2F8FC)',
    scene: 'A cheerful cute chibi child wearing a soft pastel helmet happily riding a mint-blue bicycle with a little woven front basket.',
  },
  {
    id: 'st_trans_more',
    wave: 2,
    group: 'Subtopics: Transportation',
    label: 'Transportation More',
    out: 'image/subtopics/transportation/more.webp',
    ratio: '3:4',
    bg: 'very soft ocean-cream tint (#F2F9FB)',
    scene: 'A cute little pastel sailboat gliding on a tiny calm wave with a small pastel propeller plane flying softly in the airy space above.',
  },

  // --- HOLIDAYS (3) ---
  {
    id: 'st_holidays_types',
    wave: 2,
    group: 'Subtopics: Holidays',
    label: 'Holiday Types',
    out: 'image/subtopics/holidays/types.webp',
    ratio: '3:4',
    bg: 'very soft apricot cream tint (#FFF8F1)',
    scene: 'A cozy festive storybook vignette: a tiny decorated pastel pine tree, a glowing warm paper lantern, and a neat wrapped gift box with a soft bow.',
  },
  {
    id: 'st_holidays_activities',
    wave: 2,
    group: 'Subtopics: Holidays',
    label: 'Holiday Activities',
    out: 'image/subtopics/holidays/activities.webp',
    ratio: '3:4',
    bg: 'very soft rose-cream tint (#FDF5F7)',
    scene: 'Two cute chibi children wearing tiny pastel party hats happily exchanging a neatly wrapped gift box with warm smiles.',
  },
  {
    id: 'st_holidays_more',
    wave: 2,
    group: 'Subtopics: Holidays',
    label: 'Holidays More',
    out: 'image/subtopics/holidays/more.webp',
    ratio: '3:4',
    bg: 'very soft buttercream tint (#FFFBF0)',
    scene: 'A small pastel celebration cake with a single warm candle, a tiny string of soft pastel paper bunting, and two pastel balloons.',
  },

  // --- SPORTS (3) ---
  {
    id: 'st_sports_types',
    wave: 2,
    group: 'Subtopics: Sports',
    label: 'Sport Types',
    out: 'image/subtopics/sports/types.webp',
    ratio: '3:4',
    bg: 'very soft sage-mint cream tint (#F3FAF4)',
    scene: 'A neat storybook collection of sports gear: a classic soccer ball, a pastel basketball, a wooden tennis racket, and a tiny tennis ball resting together on soft grass.',
  },
  {
    id: 'st_sports_actions',
    wave: 2,
    group: 'Subtopics: Sports',
    label: 'Sport Actions',
    out: 'image/subtopics/sports/actions.webp',
    ratio: '3:4',
    bg: 'very soft sky-mint cream tint (#F2FAF7)',
    scene: 'A cheerful cute chibi child in soft pastel athletic clothes happily jumping with a wooden jump rope on a tiny patch of green grass.',
  },
  {
    id: 'st_sports_more',
    wave: 2,
    group: 'Subtopics: Sports',
    label: 'Sports More',
    out: 'image/subtopics/sports/more.webp',
    ratio: '3:4',
    bg: 'very soft buttercream tint (#FCF9F1)',
    scene: 'A small golden storybook trophy cup, a pastel water bottle, a folded sport towel, and a cute wooden whistle arranged neatly together.',
  },
];

// ─── AUTH ────────────────────────────────────────────────────────────────────
function createAuth(keyPath) {
  const key = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  let cachedToken = null;
  let expiresAt = 0;
  async function getAccessToken() {
    const now = Math.floor(Date.now() / 1000);
    if (cachedToken && now < expiresAt - 120) return cachedToken;
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(JSON.stringify({
      iss: key.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: key.token_uri,
      exp: now + 3600,
      iat: now,
    })).toString('base64url');
    const sig = crypto.createSign('RSA-SHA256').update(`${header}.${claim}`).sign(key.private_key, 'base64url');
    const res = await fetch(key.token_uri, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${header}.${claim}.${sig}`,
      }),
    });
    const data = await res.json();
    if (!data.access_token) throw new Error(`OAuth token error: ${JSON.stringify(data)}`);
    cachedToken = data.access_token;
    expiresAt = now + (data.expires_in || 3600);
    return cachedToken;
  }
  return { projectId: key.project_id, getAccessToken };
}

function buildPrompt(item) {
  const base = item.ratio === '1:1' ? BASE_STYLE_ICON : BASE_STYLE_PORTRAIT;
  return `${item.scene} Background: ${item.bg}. ${base}`;
}

async function saveOutput(item, pngBuf) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.writeFileSync(path.join(RAW_DIR, `${item.id}.png`), pngBuf);

  const outPath = path.join(PUBLIC_DIR, item.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const [w, h] = item.ratio === '1:1' ? [512, 512] : [768, 1024];
  await sharp(pngBuf)
    .resize(w, h, { fit: 'cover', position: 'centre' })
    .webp({ quality: 86, effort: 5 })
    .toFile(outPath);

  if (item.mirrors) {
    for (const m of item.mirrors) {
      const mPath = path.join(PUBLIC_DIR, m);
      fs.mkdirSync(path.dirname(mPath), { recursive: true });
      fs.copyFileSync(outPath, mPath);
    }
  }
  return (fs.statSync(outPath).size / 1024).toFixed(1);
}

// ─── SYNC MODE ───────────────────────────────────────────────────────────────
async function runSync(auth, list, delayMs) {
  const refParts = STYLE_REFS.filter((p) => fs.existsSync(p)).map((p) => ({
    inlineData: { mimeType: 'image/webp', data: fs.readFileSync(p).toString('base64') },
  }));

  let cursor = 0;
  let ok = 0;
  const failed = [];

  async function generateOne(item, loc) {
    const url = `https://${loc}-aiplatform.googleapis.com/v1/projects/${auth.projectId}/locations/${loc}/publishers/google/models/${MODEL}:generateContent`;
    const body = JSON.stringify({
      contents: [{ role: 'user', parts: [...refParts, { text: buildPrompt(item) }] }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: item.ratio },
      },
    });

    for (let attempt = 1; attempt <= 6; attempt++) {
      const token = await auth.getAccessToken();
      const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body,
      });
      if (res.status === 429 || res.status >= 500) {
        const waitMs = attempt * 8000;
        console.warn(`  [retry ${attempt}/6] ${item.id} @${loc}: HTTP ${res.status}, đợi ${waitMs / 1000}s...`);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data).slice(0, 160)}`);
      const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (!part) throw new Error(`NO_IMAGE (${data?.candidates?.[0]?.finishReason || 'empty'})`);
      const kb = await saveOutput(item, Buffer.from(part.inlineData.data, 'base64'));
      return { kb };
    }
    throw new Error('Hết lượt retry');
  }

  async function worker(wi) {
    const loc = SYNC_LOCATIONS[wi % SYNC_LOCATIONS.length];
    while (cursor < list.length) {
      const idx = cursor++;
      const item = list[idx];
      const t0 = Date.now();
      try {
        const res = await generateOne(item, loc);
        ok++;
        console.log(`  [${idx + 1}/${list.length}] OK  ${item.id} -> ${item.out} @${loc} (${res.kb} KB, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
      } catch (err) {
        failed.push({ id: item.id, out: item.out, error: err.message });
        console.error(`  [${idx + 1}/${list.length}] ERR ${item.id} @${loc}: ${err.message}`);
      }
      if (cursor < list.length) await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  console.log(`[UI-ART SYNC] Vẽ ${list.length} ảnh qua ${SYNC_LOCATIONS.length} regions (delay ${delayMs}ms)...`);
  await auth.getAccessToken();
  await Promise.all(Array.from({ length: Math.min(SYNC_LOCATIONS.length, list.length) }, (_, wi) => worker(wi)));
  console.log(`\n=== SYNC XONG: ${ok}/${list.length} thành công, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Lỗi:', failed);
  return { ok, failed };
}

// ─── BATCH MODE (-50%) ───────────────────────────────────────────────────────
async function runBatchSubmit(auth, list, tag) {
  const refParts = STYLE_REFS.filter((p) => fs.existsSync(p)).map((p) => ({
    inlineData: { mimeType: 'image/webp', data: fs.readFileSync(p).toString('base64') },
  }));

  const lines = list.map((item) => JSON.stringify({
    key: item.id,
    request: {
      contents: [{ role: 'user', parts: [...refParts, { text: buildPrompt(item) }] }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio: item.ratio },
      },
    },
  }));

  const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const objName = `ui-art-batch/${tag}_${ts}_input.jsonl`;
  const token = await auth.getAccessToken();

  // Upload JSONL to GCS
  const upUrl = `https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=media&name=${encodeURIComponent(objName)}`;
  const upRes = await fetch(upUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/jsonl' },
    body: lines.join('\n') + '\n',
  });
  if (!upRes.ok) throw new Error(`GCS upload failed: ${upRes.status} ${await upRes.text()}`);

  const inputUri = `gs://${BUCKET}/${objName}`;
  const outputUri = `gs://${BUCKET}/ui-art-batch/${tag}_${ts}_out/`;
  const jobUrl = `https://${BATCH_LOCATION}-aiplatform.googleapis.com/v1/projects/${auth.projectId}/locations/${BATCH_LOCATION}/batchPredictionJobs`;
  const jobRes = await fetch(jobUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      displayName: `cowdi-ui-art-${tag}-${ts}`,
      model: `publishers/google/models/${MODEL}`,
      inputConfig: { instancesFormat: 'jsonl', gcsSource: { uris: [inputUri] } },
      outputConfig: { predictionsFormat: 'jsonl', gcsDestination: { outputUriPrefix: outputUri } },
    }),
  });
  const job = await jobRes.json();
  if (!jobRes.ok) throw new Error(`Batch submit failed: ${jobRes.status} ${JSON.stringify(job)}`);
  console.log(`[BATCH SUBMITTED] ${list.length} ảnh`);
  console.log(`  Job:    ${job.name}`);
  console.log(`  State:  ${job.state}`);
  console.log(`  Output: ${outputUri}`);
}

async function runBatchCollect(auth, jobName) {
  const token = await auth.getAccessToken();
  const jobUrl = `https://${BATCH_LOCATION}-aiplatform.googleapis.com/v1/${jobName}`;
  const res = await fetch(jobUrl, { headers: { Authorization: `Bearer ${token}` } });
  const job = await res.json();
  if (!res.ok) throw new Error(`Get job failed: ${res.status} ${JSON.stringify(job)}`);
  console.log(`[BATCH STATUS] ${job.state} (${job.displayName})`);
  if (job.state !== 'JOB_STATE_SUCCEEDED') {
    console.log('Job chưa xong. Hãy chờ thêm rồi chạy lại --mode batch-collect.');
    return;
  }
  const outPrefix = job.outputInfo?.gcsOutputDirectory?.replace(`gs://${BUCKET}/`, '');
  if (!outPrefix) throw new Error('Không thấy gcsOutputDirectory');

  const listUrl = `https://storage.googleapis.com/storage/v1/b/${BUCKET}/o?prefix=${encodeURIComponent(outPrefix)}`;
  const listRes = await fetch(listUrl, { headers: { Authorization: `Bearer ${token}` } });
  const listData = await listRes.json();
  const jsonlObjs = (listData.items || []).filter((o) => o.name.endsWith('.jsonl'));

  const byId = new Map(ITEMS.map((i) => [i.id, i]));
  let ok = 0;
  const failed = [];
  for (const obj of jsonlObjs) {
    const dlUrl = `https://storage.googleapis.com/storage/v1/b/${BUCKET}/o/${encodeURIComponent(obj.name)}?alt=media`;
    const dlRes = await fetch(dlUrl, { headers: { Authorization: `Bearer ${token}` } });
    const text = await dlRes.text();
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const row = JSON.parse(line);
      const item = byId.get(row.key);
      if (!item) continue;
      const part = (row?.response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (!part) {
        failed.push({ id: item.id, error: row.status || row?.response?.candidates?.[0]?.finishReason || 'NO_IMAGE' });
        continue;
      }
      const kb = await saveOutput(item, Buffer.from(part.inlineData.data, 'base64'));
      ok++;
      console.log(`  OK ${item.id} -> ${item.out} (${kb} KB)`);
    }
  }
  console.log(`\n=== BATCH COLLECT XONG: ${ok} ảnh lưu thành công, ${failed.length} lỗi ===`);
  if (failed.length) console.log('Lỗi:', failed);
}

// ─── QA HTML PREVIEW ─────────────────────────────────────────────────────────
function writePreviewHtml(list) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  const ts = Date.now();
  const cards = list.map((item) => {
    const hasOld = fs.existsSync(path.join(BACKUP_DIR, item.out));
    const ar = item.ratio === '1:1' ? '1/1' : '3/4';
    return `<div class="card">
      <div class="pair">
        <div><small>Cũ</small>${hasOld ? `<img style="aspect-ratio:${ar}" src="../backup-old-ui-art-2026-12-16/${item.out}">` : '<div class="miss">Thiếu (404)</div>'}</div>
        <div><small>Mới</small><img style="aspect-ratio:${ar}" src="../../public/${item.out}?t=${ts}"></div>
      </div>
      <b>${item.label}</b><code>${item.out}</code>
    </div>`;
  }).join('\n');

  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>QA Ảnh UI Mới vs Cũ (Cowdi)</title>
<style>body{font-family:system-ui,sans-serif;background:#f8f5ef;padding:24px;margin:0}h1{margin:0 0 16px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px}.card{background:#fff;border-radius:14px;padding:12px;box-shadow:0 2px 8px rgba(0,0,0,.06)}.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pair img{width:100%;object-fit:cover;border-radius:10px;background:#faf8f4;display:block}.miss{aspect-ratio:3/4;display:flex;align-items:center;justify-content:center;background:#fee;color:#a33;border-radius:10px;font-size:12px}small{display:block;color:#777;margin-bottom:4px;font-size:11px}b{display:block;margin-top:8px;font-size:14px}code{font-size:11px;color:#666}</style>
</head><body><h1>QA Ảnh UI Cowdi (${list.length} ảnh — Cũ vs Mới)</h1><div class="grid">${cards}</div></body></html>`;
  const outHtml = path.join(RAW_DIR, 'preview.html');
  fs.writeFileSync(outHtml, html, 'utf8');
  console.log(`Trang so sánh Cũ vs Mới: image/ui-art-new/preview.html`);
}

// ─── CLI ─────────────────────────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag, def) => {
    const i = args.indexOf(flag);
    return i >= 0 && args[i + 1] ? args[i + 1] : def;
  };
  const mode = getArg('--mode', 'sync');
  const waveArg = getArg('--wave', '1,3');
  const onlyArg = getArg('--only', '');
  const delayMs = Number(getArg('--delay', '3500'));
  const jobName = getArg('--job', '');

  let list = ITEMS;
  if (onlyArg) {
    const set = new Set(onlyArg.split(',').map((s) => s.trim()));
    list = ITEMS.filter((i) => set.has(i.id));
  } else if (waveArg !== 'all') {
    const waves = new Set(waveArg.split(',').map((s) => Number(s.trim())));
    list = ITEMS.filter((i) => waves.has(i.wave));
  }

  const auth = createAuth(KEY_PATH);

  if (mode === 'sync') {
    await runSync(auth, list, delayMs);
    writePreviewHtml(list);
  } else if (mode === 'batch-submit') {
    await runBatchSubmit(auth, list, `w${waveArg.replace(/,/g, '-')}`);
  } else if (mode === 'batch-collect') {
    if (!jobName) throw new Error('Cần truyền --job <projects/.../batchPredictionJobs/...>');
    await runBatchCollect(auth, jobName);
    writePreviewHtml(ITEMS);
  } else {
    throw new Error(`Mode không hợp lệ: ${mode}`);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

// extension/src/shared/lemmatizer.js
// Chuẩn hoá từ và sinh danh sách từ gốc ứng viên (lemma candidates) cho tiếng Anh

/** Bảng bất quy tắc phổ biến (động từ chia, danh từ số nhiều, tính từ so sánh) */
const IRREGULAR_MAP = {
  // to be / to have / to do
  am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
  has: 'have', had: 'have', having: 'have',
  does: 'do', did: 'do', done: 'do',
  // common irregular verbs
  went: 'go', gone: 'go', goes: 'go',
  saw: 'see', seen: 'see',
  ate: 'eat', eaten: 'eat',
  drank: 'drink', drunk: 'drink',
  ran: 'run',
  came: 'come',
  took: 'take', taken: 'take',
  gave: 'give', given: 'give',
  got: 'get', gotten: 'get',
  made: 'make',
  knew: 'know', known: 'know',
  thought: 'think',
  told: 'tell',
  found: 'find',
  left: 'leave',
  felt: 'feel',
  put: 'put',
  brought: 'bring',
  began: 'begin', begun: 'begin',
  kept: 'keep',
  held: 'hold',
  wrote: 'write', written: 'write',
  stood: 'stand',
  heard: 'hear',
  met: 'meet',
  paid: 'pay',
  sat: 'sit',
  spoke: 'speak', spoken: 'speak',
  lay: 'lie', lain: 'lie',
  led: 'lead',
  read: 'read',
  grew: 'grow', grown: 'grow',
  lost: 'lose',
  fell: 'fall', fallen: 'fall',
  sent: 'send',
  built: 'build',
  understood: 'understand',
  drew: 'draw', drawn: 'draw',
  broke: 'break', broken: 'break',
  spent: 'spend',
  cut: 'cut',
  rose: 'rise', risen: 'rise',
  drove: 'drive', driven: 'drive',
  bought: 'buy',
  wore: 'wear', worn: 'wear',
  chose: 'choose', chosen: 'choose',
  caught: 'catch',
  taught: 'teach',
  flew: 'fly', flown: 'fly',
  swam: 'swim', swum: 'swim',
  sang: 'sing', sung: 'sing',
  slept: 'sleep',
  won: 'win',
  threw: 'throw', thrown: 'throw',
  rode: 'ride', ridden: 'ride',
  fed: 'feed',
  fought: 'fight',
  forgot: 'forget', forgotten: 'forget',
  froze: 'freeze', frozen: 'freeze',
  hid: 'hide', hidden: 'hide',
  sold: 'sell',
  shook: 'shake', shaken: 'shake',
  stole: 'steal', stolen: 'steal',
  woke: 'wake', woken: 'wake',
  // irregular nouns
  children: 'child',
  men: 'man',
  women: 'woman',
  teeth: 'tooth',
  feet: 'foot',
  mice: 'mouse',
  geese: 'goose',
  oxen: 'ox',
  people: 'person',
  leaves: 'leaf',
  knives: 'knife',
  wives: 'wife',
  lives: 'life',
  wolves: 'wolf',
  halves: 'half',
  loaves: 'loaf',
  thieves: 'thief',
  shelves: 'shelf',
  berries: 'berry',
  puppies: 'puppy',
  kitties: 'kitty',
  ponies: 'pony',
  butterflies: 'butterfly',
  countries: 'country',
  cities: 'city',
  families: 'family',
  babies: 'baby',
  stories: 'story',
  parties: 'party',
  // adjectives
  better: 'good', best: 'good',
  worse: 'bad', worst: 'bad',
  farther: 'far', farthest: 'far', further: 'far', furthest: 'far',
};

/** Chuẩn hoá ID từ khớp với src/features/vocab/wordProgress.js */
export function normalizeWordId(raw) {
  return String(raw || '')
    .trim()
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/** Kiểm tra xem chuỗi có phải từ đơn hoặc cụm ngắn (<= 3 từ) hay không */
export function isSingleWordOrShortTerm(text) {
  const cleaned = String(text || '').trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned.length > 48) return false;
  const parts = cleaned.split(' ');
  return parts.length <= 2 && /^[a-zA-Z][a-zA-Z'\-\s]*$/.test(cleaned);
}

/**
 * Sinh danh sách các ứng viên nguyên mẫu theo thứ tự ưu tiên giảm dần.
 * Khi tra trong cowdi-lexicon.json, ứng viên đầu tiên khớp sẽ được chọn.
 */
export function getLemmaCandidates(rawWord) {
  const w = normalizeWordId(rawWord)
    .replace(/(?:'s|’s)$/i, ''); // bỏ sở hữu cách dog's -> dog

  if (!w) return [];
  const candidates = [];
  const pushUnique = (val) => {
    if (val && val.length >= 2 && !candidates.includes(val)) {
      candidates.push(val);
    }
  };

  pushUnique(w);

  if (IRREGULAR_MAP[w]) {
    pushUnique(IRREGULAR_MAP[w]);
  }

  // Quy tắc hậu tố danh từ / động từ / tính từ tiếng Anh
  if (w.length > 3) {
    // -ies -> -y (studies -> study, puppies -> puppy)
    if (w.endsWith('ies') && w.length > 4) {
      pushUnique(w.slice(0, -3) + 'y');
    }
    // -ves -> -f / -fe (wolves -> wolf, knives -> knife)
    if (w.endsWith('ves') && w.length > 4) {
      pushUnique(w.slice(0, -3) + 'f');
      pushUnique(w.slice(0, -3) + 'fe');
    }
    // -ing (running -> run, chasing -> chase, playing -> play)
    if (w.endsWith('ing') && w.length > 4) {
      const stem = w.slice(0, -3);
      pushUnique(stem);
      pushUnique(stem + 'e');
      if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
        pushUnique(stem.slice(0, -1));
      }
    }
    // -ied -> -y (studied -> study)
    if (w.endsWith('ied') && w.length > 4) {
      pushUnique(w.slice(0, -3) + 'y');
    }
    // -ed (stopped -> stop, chased -> chase, walked -> walk)
    if (w.endsWith('ed') && w.length > 3) {
      const stem = w.slice(0, -2);
      pushUnique(stem);
      pushUnique(w.slice(0, -1)); // chased -> chase
      if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
        pushUnique(stem.slice(0, -1));
      }
    }
    // -es / -s (boxes -> box, watches -> watch, dogs -> dog)
    if (w.endsWith('es') && w.length > 3) {
      if (/(?:s|x|z|ch|sh|o)es$/.test(w)) {
        pushUnique(w.slice(0, -2));
      }
      pushUnique(w.slice(0, -1));
      pushUnique(w.slice(0, -2));
    } else if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) {
      pushUnique(w.slice(0, -1));
    }
    // -ier / -iest -> -y (happier -> happy)
    if (w.endsWith('ier') && w.length > 4) pushUnique(w.slice(0, -3) + 'y');
    if (w.endsWith('iest') && w.length > 5) pushUnique(w.slice(0, -4) + 'y');
    // -er / -est (bigger -> big, faster -> fast, nicer -> nice)
    if (w.endsWith('er') && w.length > 4) {
      const stem = w.slice(0, -2);
      pushUnique(stem);
      pushUnique(w.slice(0, -1));
      if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
        pushUnique(stem.slice(0, -1));
      }
    }
    if (w.endsWith('est') && w.length > 5) {
      const stem = w.slice(0, -3);
      pushUnique(stem);
      pushUnique(stem + 'e');
      if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
        pushUnique(stem.slice(0, -1));
      }
    }
  }

  return candidates;
}

/**
 * Tìm mục khớp tốt nhất trong từ điển Cowdi (entries map).
 * Trả về { wordId, entry } hoặc null.
 */
export function findInCowdiLexicon(rawText, lexiconEntries) {
  if (!rawText || !lexiconEntries) return null;
  const direct = normalizeWordId(rawText);
  if (lexiconEntries[direct]) {
    return { wordId: direct, entry: lexiconEntries[direct] };
  }
  // Nếu là từ đơn, thử các biến thể nguyên mẫu
  if (!direct.includes(' ')) {
    const candidates = getLemmaCandidates(direct);
    for (const cand of candidates) {
      if (lexiconEntries[cand]) {
        return { wordId: cand, entry: lexiconEntries[cand] };
      }
    }
  }
  return null;
}

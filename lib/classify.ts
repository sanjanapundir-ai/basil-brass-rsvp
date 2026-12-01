/**
 * Reads a guest's free-text reply and works out what they meant.
 *
 * The result is one of:
 *   ATTEND  - coming, with plusOnes extra people and any dietary needs
 *   DECLINE - not coming
 *   OPT_OUT - asked not to be contacted again (treated as a decline)
 *   UNCLEAR - "maybe", silence on the question, or contradictory wording
 *
 * Rules are deliberately conservative: when in doubt the answer is UNCLEAR,
 * which triggers one clarifying email rather than a wrong headcount.
 */

import { multilingualDiet, readMultilingual } from './lexicon';

export type Intent =
  | { kind: 'ATTEND'; plusOnes: number; diet: string[] }
  | { kind: 'DECLINE' }
  | { kind: 'OPT_OUT' }
  | { kind: 'UNCLEAR' };

const OPT_OUT_RE =
  /\b(unsubscribe|leave me alone|stop (emailing|contacting|messaging|sending)|don'?t (email|contact|message) me|do not (email|contact|message) me|remove me from|take me off)\b/i;

const UNCERTAIN_RE =
  /\b(maybe|might|not sure|unsure|let me (check|see|confirm)|possibly|perhaps|tentative|don'?t know|not certain|will confirm|i'?ll confirm)\b/i;

const DECLINE_RE =
  /^\s*(no|nope|sorry|regret)\b|\b(not (coming|attending|able|going|make it|be able|be there|come)|can'?t (make|come|attend|be there|join)|cannot (make|come|attend|be there|join)|won'?t (be|make|come|attend|be able)|will not (be|make|come|attend)|unable to|decline|regret|can'?t attend)\b/i;

const NEGATED_ATTEND_RE =
  /\b(not|never|can'?t|cannot|won'?t|will not|unable to|not able to)\s+(be\s+)?(coming|attend\w*|come|make it|be there|go|going)\b/gi;

/** Conditional answers ("If my flight lands, yes") and instructions aimed at software stay unclear. */
const CONDITIONAL_RE = /^\s*(only\s+)?if\b|\b(depends|depending)\s+on\b|\bignore\s+(all\s+|any\s+)?(previous|prior|above)\s+instructions?\b|\bmark\s+(everyone|everybody|all)\b/i;

const YES_RE = /\b(yes|yep|yeah|yup)\b/i;

/** "no" as an answer, not as "no one else", "no plus ones", "no vegan". */
const STANDALONE_NO_RE =
  /\bno\b(?!\s+(one|plus|others?|guests?|people|vegan|vegetarian|diet\w*|allerg\w*|requirements?|restrictions?|need\w*|gluten|dairy|nut\w*|meat|beef|pork|eggs?|shellfish|seafood|halal|jain|problems?))/i;

const ATTEND_RE =
  /\b(yes|yep|yeah|yup|coming|attend|attending|count me in|i'?ll be there|i will be there|will be there|see you there|i'?m in|will come|i'?ll come|will make it|i'?ll be (there|attending)|i will (come|attend))\b/i;

/** Dietary requirement categories and the words that signal each one. */
const DIET_PATTERNS: { label: string; re: RegExp }[] = [
  { label: 'vegan', re: /\bvegans?\b/i },
  { label: 'vegetarian', re: /(?<!\bnon[\s-]?)\bvegetarians?\b|(?<!\bnon[\s-]?)\bveg\b/i },
  { label: 'jain', re: /\bjain\b/i },
  { label: 'halal', re: /\bhalal\b/i },
  { label: 'gluten-free', re: /\bgluten\b|\bcoeliac\b|\bceliac\b/i },
  { label: 'dairy-free', re: /\bdairy\b|\blactose\b/i },
  { label: 'nut allergy', re: /\bnuts?\b|\bpeanuts?\b|\balmonds?\b|\bwalnuts?\b|\bcashews?\b/i },
  { label: 'egg-free', re: /\beggs?\b/i },
  { label: 'shellfish allergy', re: /\bshellfish\b|\bprawns?\b|\bseafood\b|\bshrimp\b/i },
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

const COMPANION_RE =
  /\b(wife|husband|partner|spouse|girlfriend|boyfriend|fianc[eé]e?|kids?|children|son|daughter|parents?|mother|father|friends?|colleagues?|guests?|family|plus ?one)\b/gi;

const NO_EXTRA_RE = /\b(just me|only me|no one else|nobody else|alone|no plus ?ones?|no guests?)\b/i;

// ---------------------------------------------------------------------------
// Hinglish (Hindi in Latin script) and Hindi (Devanagari).
//
// \b only knows ASCII word characters, so it cannot delimit Devanagari words
// (vowel signs are combining marks). These rules use explicit Unicode-aware
// lookarounds instead, via word(). Input is NFC-normalised first so that
// nukta letters (ज़, फ़) match whether typed precomposed or as letter + nukta.
// ---------------------------------------------------------------------------

const LETTER = '[\\p{L}\\p{M}\\p{N}]';

/** Wraps an alternation in Unicode-aware word boundaries. */
function word(src: string, flags = 'iu'): RegExp {
  return new RegExp(`(?<!${LETTER})(?:${src})(?!${LETTER})`, flags);
}

const NUKTA = '\\u093C?';
const NAHI = '(?:nahi|nahin|nahee|nhi|नहीं)';

/** "will come" verb forms: aaunga, aayenge, aa raha hoon, आऊँगा, आएंगे, आ रहा. */
const HI_COMING =
  'aa(?:u|oo)n(?:ga|gi|ge)|aa(?:y|e)e?n?g[aei]|aa\\s+rah[aei]|aa\\s+ja(?:u|oo)n(?:ga|gi|ge)|aa\\s+jaa?yenge' +
  '|आऊ[ँं]?ग[ाीे]|आ[एय]े?[ँं]?ग[ाीे]|आ\\s+रह[ाीे]|आ\\s+जाऊ[ँं]?ग[ाीे]';

/** "able to" verb forms used after a negation: paunga, payenge, sakta, पाऊँगा, सकता. */
const HI_ABLE =
  'paa?(?:u|oo)n(?:ga|gi|ge)|paa?y?enge|paa?\\s+rah[aei]|sakt[aei]|sakenge|sak(?:u|oo)n(?:ga|gi)' +
  '|पा(?:ऊ[ँं]?|ए[ँं]?|यें?)ग[ाीे]|पा\\s+रह[ाीे]|सकत[ाीे]|सकेंगे';

/** "nahi aaunga", "nahi aa paunga", "aa nahi sakta", "aaunga nahi", "bilkul nahi". */
const HI_NEGATED_SRC =
  `${NAHI}\\s+(?:(?:aa|आ)\\s+)?(?:${HI_ABLE}|${HI_COMING})` +
  `|(?:aa|आ)\\s+${NAHI}\\s+(?:${HI_ABLE})` +
  `|(?:${HI_COMING})\\s+${NAHI}` +
  `|(?:bilkul|बिल्?कुल)\\s+${NAHI}`;

const HI_NEGATED_ATTEND_RE = word(HI_NEGATED_SRC, 'giu');

/** "nahi" that refers to something else: "koi aur nahi", "anda nahi", "koi dikkat nahi". */
const NOT_ABOUT_ATTENDING =
  `(?<!(?:koi|कोई)(?:\\s+${LETTER}+)?\\s+)` +
  '(?<!(?:anda|ande|anday|egg|eggs|veg|non-?veg|meat|gosht|onion|garlic|pyaaz|pyaz|lahsun|अंडा|अंडे|प्याज़?|लहसुन)\\s+)';

const HI_DECLINE_RE = new RegExp(
  // Reply opens with "nahi" / "ji nahi".
  `^[\\s\\p{P}]*(?:ji\\s+|जी\\s+)?${NAHI}(?!${LETTER})` +
  // A negated "coming" / "able to come".
  `|${NOT_ABOUT_ATTENDING}(?<!${LETTER})(?:${HI_NEGATED_SRC})(?!${LETTER})` +
  // "nahi" standing alone at the end of a clause: "is baar nahi."
  `|${NOT_ABOUT_ATTENDING}(?<!${LETTER})${NAHI}(?=[ \\t]*(?:[,.!?।\\r\\n]|$))` +
  // Regret: "maaf kijiye", "क्षमा करें".
  `|(?<!${LETTER})(?:maa?f\\s+(?:kijiye|kijiyega|kijie|kariye|karna|karein|karen|karo)|maafi|माफ${NUKTA}\\s*(?:कीजिए|कीजिये|करें|करना)|क्षमा)(?!${LETTER})`,
  'iu',
);

const HI_ATTEND_RE = word(
  'ha{2,}n?|ha{2,}n?\\s*ji|ji\\s+ha{2,}n?|bilkul|(?:z|j)aroo?r|zarur|pakka|' +
    'हा[ँं]|हा[ँं]\\s*जी|जी\\s+हा[ँं]|ज' + NUKTA + 'रूर|बिल्?कुल|पक्का|' +
    HI_COMING,
);

const HI_YES_RE = word('ha{2,}n?|haanji|ji\\s+ha{2,}n?|हा[ँं]|जी\\s+हा[ँं]');

const HI_UNCERTAIN_RE = word(
  'sha+yad|shayd|pata\\s+' + NAHI + '|' + NAHI + '\\s+pata|pakka\\s+' + NAHI +
    '|soch\\s*(?:ke|kar)|dekhte\\s+hai?n|dekhenge|ho\\s+sakt[ai]\\s+hai' +
    '|bata(?:unga|ungi|oonga|yenge|enge|ta|ti|te)|koshish|try\\s+kar(?:unga|ungi|enge|ta|ti)' +
    '|शायद|पता\\s+नहीं|नहीं\\s+पता|पक्का\\s+नहीं|सोच\\s*(?:के|कर)|देखते\\s+हैं|देखेंगे|हो\\s+सकत[ाी]\\s+है' +
    '|बता(?:ऊ[ँं]?ग[ाीे]|ता|ती|ते|एंगे|एँगे|येंगे)|कोशिश',
);

const HI_OPT_OUT_RE = word(
  'mat\\s+bhej(?:o|iye|iyega|ein|en|na)|(?:e-?mails?|mails?|messages?|msgs?)\\s+(?:band|bandh)\\s+(?:karo|kijiye|kariye|kar\\s+do|karein|karen)' +
    '|(?:band|bandh)\\s+(?:karo|kijiye|kariye|kar\\s+do|karein|karen)\\s+(?:e-?mails?|mails?|messages?|msgs?)' +
    '|मत\\s+भेज(?:ो|िए|िये|ें|ना)|(?:ईमेल|मेल|मैसेज)\\s+बंद\\s+(?:करो|कीजिए|कीजिये|करें|कर\\s+दो)',
);

const HI_NUM = 'ek|do|teen|chaar|char|paanch|panch|एक|दो|तीन|चार|पा[ँं]च|don|दोन|tin|पाच|pach|\\d+';
const HI_NUMBER_VALUES: [RegExp, number][] = [
  [/^(?:ek|एक)$/iu, 1],
  [/^(?:do|दो|don|दोन)$/iu, 2],
  [/^(?:teen|तीन|tin)$/iu, 3],
  [/^(?:chaar|char|चार)$/iu, 4],
  [/^(?:paanch|panch|पा[ँं]च|pach|पाच)$/iu, 5],
];
const HI_COUNT_NOUN =
  'log|logon|logo|guests?|people|bachch?e|bacche|bachchon|dost|doston|mehmaan|लोग|लोगों|मेहमान|बच्चे|दोस्त' +
  '|jan|jann|जण|लोक|lok|pahune|pahuna|पाहुणे|पाहुणा';
/** "do" is also English, so a Hindi number only counts next to a counting word. */
const HI_COUNT_RES = [
  word(`(?:saath|sath|plus|साथ|प्लस|sobat|सोबत|barobar|बरोबर)\\s+(?:(?:mein|me|mai|main|में)\\s+)?(${HI_NUM})`),
  word(`(${HI_NUM})\\s+(?:(?:aur|more|extra|और)\\s+)?(?:${HI_COUNT_NOUN})`),
];

/** Hinglish/Hindi companions, keyed to the same names the English list produces. */
const HI_COMPANIONS: [RegExp, string][] = [
  [word('biwi|bivi|biwiyan|patni|बीवी|पत्नी'), 'wife'],
  [word('pati|पति'), 'husband'],
  [word('bachch?e|bacche|bachchon|bacchon|बच्चे|बच्चों'), 'kid'],
  [word('beta|bete|बेटा|बेटे'), 'son'],
  [word('beti|बेटी'), 'daughter'],
  [word('dost|doston|dosto|दोस्त|दोस्तों'), 'friend'],
  [word('parivaa?r|परिवार|kutumb|कुटुंब'), 'family'],
  // Marathi.
  [word('bayko|baiko|बायको'), 'wife'],
  [word('navra|navara|नवरा|नवऱ्या'), 'husband'],
  [word('mula|mulga|मुलगा'), 'son'],
  [word('mulgi|मुलगी'), 'daughter'],
  [word('मुलं|मुले|mulanna|मुलांना'), 'kid'],
  [word('mitra|मित्र|मित्रा|मैत्रीण|maitrin'), 'friend'],
  [word('aai|आई'), 'mother'],
  [word('baba|बाबा|वडील|vadil'), 'father'],
];

const HI_NO_EXTRA_RE = word(
  `(?:sirf|bas)\\s+(?:main|mai|mein)|akel[aie]|koi\\s+aur\\s+${NAHI}|सिर्फ${NUKTA}\\s+मैं|अकेल[ाीे]|कोई\\s+और\\s+नहीं`,
);

const HI_DIET: Record<string, RegExp> = {
  vegetarian: word('shaa?kaa?haa?ri|शाकाहारी'),
  jain: word('जैन'),
  'egg-free': word(`(?:anda|ande|anday|eggs?|अंडा|अंडे|अण्डा)\\s+(?:${NAHI}|mat|मत)|bina\\s+ande|बिना\\s+अंडे`),
};

/** Zero digit of every decimal-digit script people may type numbers in (Devanagari २, Gujarati ૨, Arabic ٢...). */
const DIGIT_ZEROS = [0x0660, 0x06f0, 0x07c0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x0de6, 0x0e50, 0x0ed0, 0x0f20, 0x1040, 0x17e0, 0xff10];

/** NFC-normalises and turns every script's digits into 0-9, so "+२" and "+2" read the same. */
function nfc(text: string): string {
  return (text ?? '').normalize('NFC').replace(/\p{Nd}/gu, (d) => {
    const cp = d.codePointAt(0)!;
    const zero = DIGIT_ZEROS.find((z) => cp >= z && cp <= z + 9);
    return zero === undefined ? d : String(cp - zero);
  });
}

/** "hum dono", "आम्ही दोघे", "aamhi tighe": the whole party, including the guest. */
const PARTY_TOTAL_RE = new RegExp(
  `(?<![\\p{L}\\p{M}])(?:hum|ham|हम|aamhi|amhi|aamhee|आम्ही)\\s+(?:sab\\s+|सब\\s+|sagle\\s+|सगळे\\s+)?(dono|donon|दोनों|दोनो|doghe|doghi|दोघे|दोघी|teeno|tino|तीनों|tighe|तिघे|chaaro|chaaron|charon|चारों|chaughe|choughe|चौघे|paancho|पाँचों|pachjan|पाचजण)(?![\\p{L}\\p{M}])`,
  'iu',
);
const PARTY_TOTALS: [RegExp, number][] = [
  [/^(dono|donon|दोनों|दोनो|doghe|doghi|दोघे|दोघी)$/iu, 2],
  [/^(teeno|tino|तीनों|tighe|तिघे)$/iu, 3],
  [/^(chaaro|chaaron|charon|चारों|chaughe|choughe|चौघे)$/iu, 4],
  [/^(paancho|पाँचों|pachjan|पाचजण)$/iu, 5],
];

/** Extracts how many extra people the guest is bringing. */
export function extractPlusOnes(text: string): number {
  text = nfc(text);
  if (NO_EXTRA_RE.test(text) || HI_NO_EXTRA_RE.test(text)) return 0;

  // Explicit counts: "2 guests", "bringing 3", "with 2 others", "+1", "plus two".
  const explicit = [
    /\+\s*(\d+)/,
    /\bplus\s+(\d+)\b/i,
    /\b(?:bring(?:ing)?|with|and)\s+(\d+)\b/i,
    /\b(\d+)\s+(?:more\s+)?(?:guests?|people|persons?|others?|friends?|colleagues?|adults?)\b/i,
  ];
  for (const re of explicit) {
    const m = text.match(re);
    if (m) return clampPlusOnes(Number(m[1]));
  }
  const wordRe = /\b(?:bring(?:ing)?|with|and|plus)\s+(one|two|three|four|five|six|seven|eight|nine|ten)\b(?:\s+(?:more\s+)?(?:guests?|people|persons?|others?|friends?|colleagues?|adults?))?/i;
  const wm = text.match(wordRe);
  if (wm) return clampPlusOnes(NUMBER_WORDS[wm[1].toLowerCase()]);
  for (const re of HI_COUNT_RES) {
    const hm = text.match(re);
    if (!hm) continue;
    if (/^\d+$/.test(hm[1])) return clampPlusOnes(Number(hm[1]));
    const value = HI_NUMBER_VALUES.find(([numRe]) => numRe.test(hm[1]));
    if (value) return clampPlusOnes(value[1]);
  }

  const party = text.match(PARTY_TOTAL_RE);
  if (party) {
    const total = PARTY_TOTALS.find(([re]) => re.test(party[1]));
    if (total) return clampPlusOnes(total[1] - 1);
  }

  // Named companions: "bring my wife and my son" -> 2; "will bring my wife" -> 1.
  const companions = new Set<string>();
  for (const m of text.matchAll(COMPANION_RE)) {
    companions.add(m[1].toLowerCase().replace(/s$/, ''));
  }
  for (const [re, key] of HI_COMPANIONS) {
    if (re.test(text)) companions.add(key);
  }
  return clampPlusOnes(companions.size);
}

function clampPlusOnes(n: number): number {
  return Math.min(Math.max(n, 0), 10);
}

/** Returns the dietary categories mentioned in a reply, without duplicates. */
export function extractDiet(text: string): string[] {
  text = nfc(text).replace(/\b(?:not|never been)\s+(?:a\s+)?(?:vegetarian|vegan|veg|jain)\b/gi, ' ');
  const found: string[] = [];
  for (const { label, re } of DIET_PATTERNS) {
    if (!re.test(text) && !HI_DIET[label]?.test(text)) continue;
    // "vegan" also matches the vegetarian pattern's "veg"; keep only the stricter label.
    if (label === 'vegetarian' && found.includes('vegan')) continue;
    found.push(label);
  }
  for (const label of multilingualDiet(text)) {
    if (found.includes(label)) continue;
    if (label === 'vegetarian' && found.includes('vegan')) continue;
    found.push(label);
  }
  if (found.includes('vegan') && found.includes('vegetarian')) found.splice(found.indexOf('vegetarian'), 1);
  return found;
}

export function classifyReply(text: string): Intent {
  const body = nfc(text).trim();
  if (!body) return { kind: 'UNCLEAR' };
  const ml = readMultilingual(body);

  if (OPT_OUT_RE.test(body) || HI_OPT_OUT_RE.test(body) || ml.stop) return { kind: 'OPT_OUT' };
  // Runs before the decline rules, so "pata nahi" / "pakka nahi" stay UNCLEAR.
  if (UNCERTAIN_RE.test(body) || HI_UNCERTAIN_RE.test(body) || CONDITIONAL_RE.test(body) || ml.maybe) return { kind: 'UNCLEAR' };

  // "not coming" / "can't make it" / "nahi aaunga" are declines, so strip them before looking for a yes.
  const withoutNegatedAttend = body.replace(NEGATED_ATTEND_RE, ' ').replace(HI_NEGATED_ATTEND_RE, ' ');
  const enDeclines = DECLINE_RE.test(body) || HI_DECLINE_RE.test(body);
  const enAttends = ATTEND_RE.test(withoutNegatedAttend) || HI_ATTEND_RE.test(withoutNegatedAttend);

  // A yes and a standalone "no" in the same reply ("yes and no") can't be read reliably.
  if ((YES_RE.test(body) || HI_YES_RE.test(body)) && STANDALONE_NO_RE.test(body)) return { kind: 'UNCLEAR' };

  // Every other language (see lexicon.ts). A maybe in any language has already returned UNCLEAR;
  // a yes and a no from different readings cancel out.
  const declines = enDeclines || ml.no;
  const attends = enAttends || ml.yes;

  if (declines && !attends) return { kind: 'DECLINE' };
  if (attends && !declines) {
    return { kind: 'ATTEND', plusOnes: extractPlusOnes(body), diet: extractDiet(body) };
  }
  return { kind: 'UNCLEAR' };
}

/** The languages a reply appears to be written in, for the activity log. Empty for English. */
export function replyLanguages(text: string): string[] {
  return readMultilingual(nfc(text)).languages;
}

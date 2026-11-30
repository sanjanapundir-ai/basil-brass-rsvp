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
  /\b(not|never|can'?t|cannot|won'?t|will not)\s+(be\s+)?(coming|attend\w*|come|make it|be there|go|going)\b/gi;

const YES_RE = /\b(yes|yep|yeah|yup)\b/i;

/** "no" as an answer, not as "no one else", "no plus ones", "no vegan". */
const STANDALONE_NO_RE =
  /\bno\b(?!\s+(one|plus|others?|guests?|people|vegan|vegetarian|diet\w*|allerg\w*|requirements?|restrictions?|need\w*|gluten|dairy|nut\w*|meat|beef|pork|eggs?|shellfish|seafood|halal|jain|problems?))/i;

const ATTEND_RE =
  /\b(yes|yep|yeah|yup|coming|attend|attending|count me in|i'?ll be there|i will be there|will be there|see you there|i'?m in|will come|i'?ll come|will make it|i'?ll be (there|attending)|i will (come|attend))\b/i;

/** Dietary requirement categories and the words that signal each one. */
const DIET_PATTERNS: { label: string; re: RegExp }[] = [
  { label: 'vegan', re: /\bvegans?\b/i },
  { label: 'vegetarian', re: /\bvegetarians?\b|\bveg\b/i },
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

/** Extracts how many extra people the guest is bringing. */
export function extractPlusOnes(text: string): number {
  if (NO_EXTRA_RE.test(text)) return 0;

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

  // Named companions: "bring my wife and my son" -> 2; "will bring my wife" -> 1.
  const companions = new Set<string>();
  for (const m of text.matchAll(COMPANION_RE)) {
    companions.add(m[1].toLowerCase().replace(/s$/, ''));
  }
  return clampPlusOnes(companions.size);
}

function clampPlusOnes(n: number): number {
  return Math.min(Math.max(n, 0), 10);
}

/** Returns the dietary categories mentioned in a reply, without duplicates. */
export function extractDiet(text: string): string[] {
  const found: string[] = [];
  for (const { label, re } of DIET_PATTERNS) {
    if (!re.test(text)) continue;
    // "vegan" also matches the vegetarian pattern's "veg"; keep only the stricter label.
    if (label === 'vegetarian' && found.includes('vegan')) continue;
    found.push(label);
  }
  return found;
}

export function classifyReply(text: string): Intent {
  const body = (text ?? '').trim();
  if (!body) return { kind: 'UNCLEAR' };

  if (OPT_OUT_RE.test(body)) return { kind: 'OPT_OUT' };
  if (UNCERTAIN_RE.test(body)) return { kind: 'UNCLEAR' };

  // "not coming" / "can't make it" are declines, so strip them before looking for a yes.
  const withoutNegatedAttend = body.replace(NEGATED_ATTEND_RE, ' ');
  const declines = DECLINE_RE.test(body);
  const attends = ATTEND_RE.test(withoutNegatedAttend);

  // A yes and a standalone "no" in the same reply ("yes and no") can't be read reliably.
  if (YES_RE.test(body) && STANDALONE_NO_RE.test(body)) return { kind: 'UNCLEAR' };

  if (declines && !attends) return { kind: 'DECLINE' };
  if (attends && !declines) {
    return { kind: 'ATTEND', plusOnes: extractPlusOnes(body), diet: extractDiet(body) };
  }
  return { kind: 'UNCLEAR' };
}

import type { LangCode } from './types'

/**
 * The four Unicode blocks share one layout, so a character's offset inside
 * its block says what it is. That gives one consistent transliteration
 * instead of thousands of hand-typed ones that can drift from the script.
 */
export const BLOCK: Record<LangCode, number> = { ta: 0x0b80, te: 0x0c00, kn: 0x0c80, ml: 0x0d00 }

const VOWEL: Record<number, string> = {
  0x05: 'a', 0x06: 'ā', 0x07: 'i', 0x08: 'ī', 0x09: 'u', 0x0a: 'ū', 0x0b: 'ṛ',
  0x0e: 'e', 0x0f: 'ē', 0x10: 'ai', 0x12: 'o', 0x13: 'ō', 0x14: 'au',
}
const SIGN: Record<number, string> = {
  0x3e: 'ā', 0x3f: 'i', 0x40: 'ī', 0x41: 'u', 0x42: 'ū', 0x43: 'ṛ',
  0x46: 'e', 0x47: 'ē', 0x48: 'ai', 0x4a: 'o', 0x4b: 'ō', 0x4c: 'au', 0x57: 'au',
}
const CONS: Record<number, string> = {
  0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'ṅ',
  0x1a: 'ch', 0x1b: 'chh', 0x1c: 'j', 0x1d: 'jh', 0x1e: 'ñ',
  0x1f: 'ṭ', 0x20: 'ṭh', 0x21: 'ḍ', 0x22: 'ḍh', 0x23: 'ṇ',
  0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n',
  0x2a: 'p', 0x2b: 'ph', 0x2c: 'b', 0x2d: 'bh', 0x2e: 'm',
  0x2f: 'y', 0x30: 'r', 0x31: 'ṟ', 0x32: 'l', 0x33: 'ḷ', 0x34: 'zh', 0x35: 'v',
  0x36: 'sh', 0x37: 'ṣ', 0x38: 's', 0x39: 'h',
}
const CHILLU: Record<number, string> = { 0x7a: 'ṇ', 0x7b: 'n', 0x7c: 'r', 0x7d: 'l', 0x7e: 'ḷ', 0x7f: 'k' }
const VIRAMA = 0x4d
const NASALS = [0x19, 0x1e, 0x23, 0x28, 0x29, 0x2e]
const TAMIL_STOPS: Record<number, [hard: string, soft: string, afterNasal: string]> = {
  0x15: ['k', 'g', 'g'], 0x1a: ['ch', 's', 'j'], 0x1f: ['ṭ', 'ḍ', 'ḍ'], 0x24: ['t', 'd', 'd'], 0x2a: ['p', 'b', 'b'],
}
/** Loanwords and names that do not follow the Tamil voicing rules. */
const TAMIL_EXCEPTIONS: Record<string, string> = { 'காபி': 'kāpi', 'சென்னையில்': 'chennaiyil' }

const ZERO_WIDTH = /[\u200b-\u200d\ufeff]/g
/** Old Malayalam chillu spellings (letter + virama + ZWJ) to the single modern character. */
const OLD_CHILLU: [RegExp, string][] = [
  [/ണ്\u200d/g, 'ൺ'], [/ന്\u200d/g, 'ൻ'], [/ര്\u200d/g, 'ർ'], [/ല്\u200d/g, 'ൽ'], [/ള്\u200d/g, 'ൾ'],
]
export function cleanScript(text: string): string {
  let out = text.normalize('NFC')
  for (const [re, ch] of OLD_CHILLU) out = out.replace(re, ch)
  return out.replace(ZERO_WIDTH, '')
}

export function hasScript(text: string): boolean {
  return /[\u0b80-\u0bff\u0c00-\u0d7f]/.test(text)
}

export function transliterate(text: string, lang: LangCode): string {
  return cleanScript(text).split(/(\s+|[.,?!])/).map((w) => word(w, lang)).join('')
}

function word(w: string, lang: LangCode): string {
  if (!hasScript(w)) return w
  if (lang === 'ta' && TAMIL_EXCEPTIONS[w]) return TAMIL_EXCEPTIONS[w]
  const base = BLOCK[lang]
  const cp = [...w].map((c) => c.codePointAt(0)! - base)
  let out = ''
  for (let i = 0; i < cp.length; i++) {
    const c = cp[i]
    if (VOWEL[c]) { out += VOWEL[c]; continue }
    if (lang === 'ml' && CHILLU[c]) { out += CHILLU[c]; continue }
    if (c === 0x02) { out += anusvara(cp[i + 1], lang); continue }
    if (c === 0x03) { out += 'ḥ'; continue }
    if (!CONS[c]) continue

    const next = cp[i + 1]
    const prev = cp[i - 1] === VIRAMA ? cp[i - 2] : undefined
    let roman = CONS[c]
    if (lang === 'ta') {
      // Clusters that are not said the way they are spelled.
      if (c === 0x31 && next === VIRAMA && cp[i + 2] === 0x31) { out += 'tr'; i += 2; out += vowelAfter(cp, i, lang); i += skip(cp, i); continue }
      if (c === 0x29 && next === VIRAMA && cp[i + 2] === 0x31) { out += 'ndr'; i += 2; out += vowelAfter(cp, i, lang); i += skip(cp, i); continue }
      const stop = TAMIL_STOPS[c]
      if (stop) {
        if (next === VIRAMA) roman = stop[0]
        else if (i === 0) roman = c === 0x1a ? 's' : stop[0]
        else if (prev === undefined) roman = stop[1]
        else if (NASALS.includes(prev)) roman = stop[2]
        else roman = TAMIL_STOPS[prev] ? stop[0] : stop[1]
      }
    }
    if (lang === 'ml' && next === VIRAMA && cp[i + 2] === 0x31 && (c === 0x28 || c === 0x31)) {
      out += c === 0x28 ? 'nt' : 'tt'; i += 2; out += vowelAfter(cp, i, lang); i += skip(cp, i); continue
    }
    // ch + ch reads as "cch", not "chch".
    if ((c === 0x1a) && next === VIRAMA && (cp[i + 2] === 0x1a || cp[i + 2] === 0x1b)) roman = 'c'
    out += roman + vowelAfter(cp, i, lang)
    i += skip(cp, i)
  }
  return out
}
function skip(cp: number[], i: number) { return SIGN[cp[i + 1]] || cp[i + 1] === VIRAMA ? 1 : 0 }
function vowelAfter(cp: number[], i: number, lang: LangCode): string {
  const n = cp[i + 1]
  if (n === VIRAMA) return lang === 'ml' && i + 2 >= cp.length ? 'ŭ' : ''
  return SIGN[n] ?? 'a'
}
function anusvara(next: number | undefined, lang: LangCode): string {
  if (next === undefined || lang === 'ml') return 'm'
  if (next >= 0x15 && next <= 0x19) return 'ṅ'
  if (next >= 0x1a && next <= 0x1e) return 'ñ'
  if (next >= 0x1f && next <= 0x23) return 'ṇ'
  if (next >= 0x24 && next <= 0x28) return 'n'
  return 'm'
}

/** Split a word into written syllables, keeping conjuncts and vowel signs together. */
export function syllables(text: string, lang: LangCode): string[] {
  const base = BLOCK[lang]
  const out: string[] = []
  let joinNext = false
  for (const ch of cleanScript(text)) {
    const c = ch.codePointAt(0)! - base
    const mark = SIGN[c] !== undefined || c === VIRAMA || c === 0x02 || c === 0x03
    if (out.length && (mark || joinNext)) out[out.length - 1] += ch
    else out.push(ch)
    // Tamil shows the pulli and does not stack; the others join across the virama.
    joinNext = c === VIRAMA && lang !== 'ta'
  }
  return out
}

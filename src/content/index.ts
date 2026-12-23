import { parseCourse } from '../engine/parse'
import { transliterate } from '../engine/script'
import type { Course, Item, LangCode, Lesson, Unit } from '../engine/types'
import { HINTS, SCRIPTS } from './scripts'
import ta from './ta/course.txt?raw'
import te from './te/course.txt?raw'
import ml from './ml/course.txt?raw'
import kn from './kn/course.txt?raw'

/** Set a language to true only after a proficient speaker has checked all of its lessons. */
const REVIEWED: Record<LangCode, boolean> = { ta: false, te: false, ml: false, kn: false }

const chunk = <T,>(list: T[], size: number): T[][] => {
  const parts = Math.ceil(list.length / size)
  const each = Math.ceil(list.length / parts)
  return Array.from({ length: parts }, (_, i) => list.slice(i * each, (i + 1) * each))
}

function scriptUnits(lang: LangCode): Unit[] {
  const sc = SCRIPTS[lang]
  const letter = (s: string, unitId: string): Item => {
    const t = letterSound(s, lang)
    return { id: `${lang}:l:${s}`, kind: 'letter', s, t, en: sc.hints?.[s] ?? HINTS[t] ?? t, unitId }
  }
  const make = (id: string, title: string, goal: string, script: string, notes: Unit['notes'], groups: { title: string; items: Item[] }[]): Unit => {
    const items = groups.flatMap((g) => g.items)
    return {
      id, level: 'A0', title, goal, script, items, words: [], sentences: [], notes,
      lessons: [
        ...groups.map((g, i): Lesson => ({ id: `${id}.${i + 1}`, unitId: id, kind: 'letters', title: g.title, items: g.items })),
        { id: `${id}.check`, unitId: id, kind: 'check', title: 'Unit check', items },
      ],
    }
  }
  const vowels = [...sc.vowels].map((c) => letter(c, 'vowels'))
  const half = Math.ceil(vowels.length / 2)
  const [first, ...later] = sc.groups
  const mid = Math.ceil(later.length / 2)
  const consUnit = (id: string, title: string, goal: string, groups: typeof sc.groups) =>
    make(id, title, goal, groups[0].letters[0] + groups[0].letters[1],
      groups.map((g) => ({ title: g.title, body: g.about })),
      groups.map((g) => ({ title: g.title, items: [...g.letters].map((c) => letter(c, id)) })))
  const signs = [...sc.signs].map((v): Item => {
    const s = sc.base + v
    const t = transliterate(s, lang)
    const vowel = t.replace(/^[^aeiouāīūēōṛ]+/, '')
    return { id: `${lang}:l:${s}`, kind: 'letter', s, t, en: `${transliterate(sc.base, lang).slice(0, -1)} + ${HINTS[vowel] ?? vowel}`, unitId: 'signs' }
  })
  const sHalf = Math.ceil(signs.length / 2)
  return [
    make('vowels', 'Vowels', 'Recognize and write the vowels', sc.vowels.slice(0, 2), sc.intro.slice(0, 1), [
      { title: 'Vowels 1', items: vowels.slice(0, half) }, { title: 'Vowels 2', items: vowels.slice(half) },
    ]),
    consUnit('cons1', 'First consonants', 'Read the most useful consonants', [first, ...later.slice(0, mid)]),
    make('signs', 'Vowel signs', 'Read a consonant with any vowel attached', sc.base + sc.signs[0], [
      ...sc.intro.slice(1),
      { title: 'One consonant, many vowels', body: `A vowel written alone, as in ${sc.vowels[1]}, starts a word. After a consonant it becomes a sign: ${sc.base} + ${sc.vowels[1]} = ${sc.base}${sc.signs[0]}.` },
    ], [
      { title: 'Vowel signs 1', items: signs.slice(0, sHalf) }, { title: 'Vowel signs 2', items: signs.slice(sHalf) },
    ]),
    consUnit('cons2', 'Remaining consonants', 'Read every letter of the script', later.slice(mid)),
  ]
}
function letterSound(s: string, lang: LangCode): string {
  // Taught alone, a Tamil letter is given its basic name sound.
  if (lang === 'ta') { const names: Record<string, string> = { 'ச': 'cha' }; if (names[s]) return names[s] }
  return transliterate(s, lang)
}

function addLessons(units: Unit[]) {
  for (const u of units) {
    const add = (kind: Lesson['kind'], title: string, items: Item[]) =>
      u.lessons.push({ id: `${u.id}.${kind === 'check' ? 'check' : u.lessons.length + 1}`, unitId: u.id, kind, title, items })
    const groups = chunk(u.words, 6)
    groups.forEach((g, i) => add('words', `Words ${i + 1}`, g))
    add('sentences', 'Sentences', u.sentences)
    if (u.dialogue) add('dialogue', u.dialogue.title, u.dialogue.lines.map((l) => l.item))
    if (u.reading) add('reading', `Read: ${u.reading.title}`, u.reading.lines)
    add('check', 'Unit check', u.items)
  }
}

function build(code: LangCode, name: string, native: string, bcp47: string, where: string, text: string): Course {
  const a1 = parseCourse(text, code)
  addLessons(a1)
  const a0 = scriptUnits(code)
  const exam = (level: 'A0' | 'A1', from: Unit[]): Unit => {
    const id = `exam${level}`
    const items = from.flatMap((u) => u.items)
    return {
      id, level, title: `${level} level test`, script: native, goal: `Show what you can do at ${level}`,
      items: [], words: [], sentences: [], notes: [],
      lessons: [{ id: `${id}.exam`, unitId: id, kind: 'exam', title: 'Level test', items }],
    }
  }
  return {
    code, name, native, bcp47, where, reviewed: REVIEWED[code], script: SCRIPTS[code],
    units: [...a0, exam('A0', a0), ...a1, exam('A1', a1)],
  }
}

export const COURSES: Record<LangCode, Course> = {
  ta: build('ta', 'Tamil', 'தமிழ்', 'ta-IN', 'Tamil Nadu, Puducherry, Sri Lanka, Singapore', ta),
  te: build('te', 'Telugu', 'తెలుగు', 'te-IN', 'Andhra Pradesh and Telangana', te),
  ml: build('ml', 'Malayalam', 'മലയാളം', 'ml-IN', 'Kerala and Lakshadweep', ml),
  kn: build('kn', 'Kannada', 'ಕನ್ನಡ', 'kn-IN', 'Karnataka', kn),
}
export const LANGS = Object.keys(COURSES) as LangCode[]

/** Every distinct item of a course, for the dictionary and revision. */
const cache = new Map<LangCode, Map<string, Item>>()
export function allItems(code: LangCode): Map<string, Item> {
  let m = cache.get(code)
  if (!m) {
    m = new Map()
    for (const u of COURSES[code].units) for (const i of u.items) if (!m.has(i.id)) m.set(i.id, i)
    cache.set(code, m)
  }
  return m
}

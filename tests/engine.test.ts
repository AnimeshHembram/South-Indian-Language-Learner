import { describe, expect, it } from 'vitest'
import { allItems, COURSES, LANGS } from '../src/content'
import { checkOrder, checkTyped, tokens } from '../src/engine/check'
import { lessonSteps } from '../src/engine/exercises'
import { BLOCK, cleanScript, syllables, transliterate } from '../src/engine/script'
import { DAY, review } from '../src/engine/srs'
import { blankLang, nextLesson, streak, unitOpen } from '../src/engine/store'

describe('transliteration', () => {
  it.each([
    ['ta', 'வணக்கம்', 'vaṇakkam'], ['ta', 'நன்றி', 'nandri'], ['ta', 'நேற்று', 'nētru'], ['ta', 'தங்கை', 'taṅgai'], ['ta', 'தம்பி', 'tambi'], ['ta', 'பத்து', 'pattu'], ['ta', 'சோறு', 'sōṟu'], ['ta', 'தமிழ்', 'tamizh'], ['ta', 'மூன்று', 'mūndru'],
    ['te', 'నమస్కారం', 'namaskāram'], ['te', 'అన్నం', 'annam'], ['te', 'పండు', 'paṇḍu'], ['te', 'గంట', 'gaṇṭa'], ['te', 'తెలుగు', 'telugu'],
    ['ml', 'എന്റെ', 'ente'], ['ml', 'ഞാൻ', 'ñān'], ['ml', 'വീട്', 'vīṭŭ'], ['ml', 'മലയാളം', 'malayāḷam'], ['ml', 'അച്ഛൻ', 'acchhan'], ['ml', 'സ്റ്റേഷൻ', 'sttēṣan'],
    ['kn', 'ಅಂಗಡಿ', 'aṅgaḍi'], ['kn', 'ಸಂಜೆ', 'sañje'], ['kn', 'ಕನ್ನಡ', 'kannaḍa'], ['kn', 'ಹಣ್ಣು', 'haṇṇu'],
  ] as const)('%s %s', (lang, s, t) => expect(transliterate(s, lang)).toBe(t))
})
describe('syllables', () => {
  it('keeps clusters together', () => {
    expect(syllables('அம்மா', 'ta')).toEqual(['அ', 'ம்', 'மா'])
    expect(syllables('నమస్కారం', 'te')).toEqual(['న', 'మ', 'స్కా', 'రం'])
  })
})
describe('answers', () => {
  const water = allItems('te').get('te:w:నీళ్ళు')!
  it('accepts script, notes romanized answers, spots one-letter slips', () => {
    expect(checkTyped(' నీళ్ళు ', water)).toBe('correct')
    expect(checkTyped('neellu', water)).toBe('translit')
    expect(checkTyped('నీళ్ళ', water)).toBe('close')
    expect(checkTyped('పాలు', water)).toBe('wrong')
  })
  it('accepts old and new Malayalam chillu spellings', () => expect(checkTyped('ഞാന്\u200d', allItems('ml').get('ml:w:ഞാൻ')!)).toBe('correct'))
  it('accepts a listed second word order', () => {
    const s = allItems('ta').get('ta:s:நான் நாளை வருவேன்')!
    expect(checkOrder(['நாளை', 'நான்', 'வருவேன்'], s)).toBe(true)
    expect(checkOrder(['வருவேன்', 'நான்', 'நாளை'], s)).toBe(false)
  })
})
describe('revision', () => {
  it('spaces correct answers and brings mistakes back at once', () => {
    let c = review(undefined, true, 0); expect(c.ivl).toBe(1)
    expect(review(c, true, 10)).toBe(c)
    c = review(c, true, DAY); expect(c.ivl).toBe(3)
    c = review(c, true, 4 * DAY); expect(c.ivl).toBeGreaterThan(5)
    expect(review(c, false, 5 * DAY).due).toBe(5 * DAY)
  })
  it('counts a streak across days', () => expect(streak({ '2026-12-21': 3, '2026-12-22': 1 }, new Date(2026, 11, 23))).toBe(2))
})
describe.each(LANGS)('%s course', (lang) => {
  const course = COURSES[lang]
  const prose = course.units.flatMap((u) => [...u.items, ...(u.dialogue?.lines.map((l) => l.item) ?? []), ...(u.reading?.lines ?? [])])
  it('uses only its own script', () => {
    for (const i of prose) for (const text of [i.s, i.spoken ?? '', ...(i.alts ?? [])]) for (const ch of text.replace(/[\s.,?!]/g, '')) {
      const off = ch.codePointAt(0)! - BLOCK[lang]
      expect(off >= 0 && off < 128, `${ch} in ${text}`).toBe(true)
    }
  })
  it('has clean, unique, fully transliterated items', () => {
    const ids = new Set<string>()
    for (const u of course.units) for (const i of u.items) {
      expect(ids.has(i.id), i.id).toBe(false); ids.add(i.id)
      expect(i.s).toBe(cleanScript(i.s)); expect(i.t).toMatch(/^[a-zāīūēōŭṛṅñṭḍṇḷṟṣḥ ,.?]+$/i); expect(i.en).not.toBe('')
    }
  })
  it('lists word orders made of the same words', () => {
    for (const i of prose) for (const a of i.alts ?? []) expect(tokens(a).sort()).toEqual(tokens(i.s).sort())
  })
  it('builds every lesson, with and without sound', () => {
    for (const audio of [true, false]) for (const u of course.units) for (const l of u.lessons) for (let n = 0; n < 5; n++) {
      const steps = lessonSteps(course, l, audio)
      expect(steps.length, l.id).toBeGreaterThan(2)
      for (const s of steps) {
        if (s.kind === 'choice') {
          expect(s.options.length, l.id).toBeGreaterThan(1)
          expect(new Set(s.options.map((o) => o.label)).size, l.id).toBe(s.options.length)
          expect(s.answer).toBeGreaterThanOrEqual(0)
          if (!audio) expect(s.listen).toBeUndefined()
        }
        if (s.kind === 'match') expect(s.items.length).toBeGreaterThan(1)
        if (s.kind === 'build') expect(checkOrder(s.tiles, s.item)).toBe(false)
      }
    }
  })
  it('opens units one at a time', () => {
    const l = blankLang()
    expect(nextLesson(l, course.units)!.lesson.id).toBe('vowels.1')
    expect(unitOpen(l, course.units, 1)).toBe(false)
    l.best['vowels.check'] = 0.8
    expect(unitOpen(l, course.units, 1)).toBe(true)
  })
})

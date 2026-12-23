import { checkOrder, tokens } from './check'
import { syllables } from './script'
import type { Course, Exercise, Item, Lesson, Option, Skill, Unit } from './types'

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
export const sample = <T,>(list: readonly T[], n: number) => shuffle(list).slice(0, n)
/** Shuffle, but never hand back the solved order. */
function scrambled(parts: string[], solved: (p: string[]) => boolean = (p) => p.join('|') === parts.join('|')): string[] {
  for (let i = 0; i < 20; i++) { const s = shuffle(parts); if (!solved(s)) return s }
  return [...parts].reverse()
}

export type Side = 'meaning' | 'script' | 'sound'
const show = (i: Item, side: Side): string => (side === 'script' ? i.s : side === 'sound' ? i.t : i.en)

function others(item: Item, pool: Item[], side: Side, n = 3): Item[] {
  const seen = new Set([show(item, side)])
  const out: Item[] = []
  const same = shuffle(pool.filter((p) => p.kind === item.kind))
  // Prefer near neighbours (the same unit) because easy distractors teach little.
  same.sort((a, b) => Number(b.unitId === item.unitId) - Number(a.unitId === item.unitId))
  for (const p of same) {
    if (p.id === item.id || p.en === item.en || p.t === item.t || seen.has(show(p, side))) continue
    seen.add(show(p, side))
    out.push(p)
    if (out.length === n) break
  }
  return out
}
function choice(item: Item, pool: Item[], from: Side | 'listen', to: Side, skill: Skill, ask: string): Exercise {
  const opts = shuffle([item, ...others(item, pool, to)])
  return {
    kind: 'choice', skill, ask, item,
    ...(from === 'listen' ? { listen: item } : { prompt: show(item, from), promptScript: from === 'script' }),
    options: opts.map((o): Option => ({ label: show(o, to), script: to === 'script', item: o })),
    answer: opts.indexOf(item),
  }
}
export const ex = {
  read: (i: Item, pool: Item[]) => i.kind === 'letter'
    ? choice(i, pool, 'script', 'sound', 'reading', 'What sound is this?')
    : choice(i, pool, 'script', 'meaning', 'reading', 'What does this mean?'),
  recall: (i: Item, pool: Item[]) => i.kind === 'letter'
    ? choice(i, pool, 'sound', 'script', 'reading', 'Which letter makes this sound?')
    : choice(i, pool, 'meaning', 'script', 'vocabulary', 'How do you say this?'),
  listen: (i: Item, pool: Item[]) => choice(i, pool, 'listen', i.kind === 'letter' ? 'script' : 'meaning', 'listening', 'What do you hear?'),
  match: (items: Item[]): Exercise => ({ kind: 'match', skill: 'vocabulary', items: distinct(items).slice(0, 5) }),
  build: (i: Item): Exercise => ({ kind: 'build', skill: 'grammar', item: i, tiles: scrambled(tokens(i.s), (p) => checkOrder(p, i)) }),
  type: (i: Item): Exercise => ({ kind: 'type', skill: 'writing', item: i }),
  spell: (i: Item): Exercise => ({ kind: 'type', skill: 'writing', item: i, listen: true }),
  scramble: (i: Item, c: Course): Exercise => ({ kind: 'scramble', skill: 'writing', item: i, tiles: scrambled(syllables(i.s, c.code)) }),
  trace: (i: Item): Exercise => ({ kind: 'trace', item: i }),
  speak: (i: Item): Exercise => ({ kind: 'speak', item: i }),
  flash: (i: Item): Exercise => ({ kind: 'flash', item: i }),
  /** Blank one word. Distractors come from other sentences, never from an accepted variant. */
  missing: (i: Item, pool: Item[]): Exercise | undefined => {
    const words = tokens(i.s)
    if (words.length < 3) return undefined
    const at = Math.floor(Math.random() * words.length)
    const wrong = sample([...new Set(pool.filter((p) => p.kind === 'sentence' && p.id !== i.id).flatMap((p) => tokens(p.s)))].filter((w) => !words.includes(w)), 3)
    if (wrong.length < 3) return undefined
    const labels = shuffle([words[at], ...wrong])
    return {
      kind: 'choice', skill: 'grammar', ask: `Complete the sentence: "${i.en}"`, item: i,
      prompt: words.map((w, k) => (k === at ? '____' : w)).join(' '), promptScript: true,
      options: labels.map((label) => ({ label, script: true })), answer: labels.indexOf(words[at]),
    }
  },
}
function distinct(items: Item[]): Item[] {
  const en = new Set<string>(), s = new Set<string>()
  return shuffle(items).filter((i) => {
    const e = i.kind === 'letter' ? i.t : i.en
    if (en.has(e) || s.has(i.s)) return false
    en.add(e); s.add(i.s)
    return true
  })
}
export const canScramble = (i: Item, c: Course) => syllables(i.s, c.code).length >= 3
export const canBuild = (i: Item) => tokens(i.s).length >= 3

export function dialogueSteps(unit: Unit): Exercise[] {
  const lines = unit.dialogue?.lines ?? []
  const mine = lines.filter((l) => l.me).map((l) => l.item)
  return lines.flatMap((l, k): Exercise[] => {
    if (!l.me) return []
    const pool = distinct([...mine, ...unit.sentences]).filter((p) => p.s !== l.item.s && p.en !== l.item.en)
    const opts = shuffle([l.item, ...pool.slice(0, 2)])
    return [{
      kind: 'choice', skill: 'speaking', ask: `Your turn. Say: "${l.item.en}"`, item: l.item, context: lines.slice(0, k),
      options: opts.map((o) => ({ label: o.s, script: true, item: o })), answer: opts.indexOf(l.item),
    }]
  })
}
export function readingSteps(unit: Unit): Exercise[] {
  const r = unit.reading
  if (!r) return []
  return r.questions.map((q): Exercise => {
    const opts = shuffle(q.options)
    return { kind: 'choice', skill: 'reading', ask: q.q, passage: r.lines, options: opts.map((label) => ({ label, script: false })), answer: opts.indexOf(q.options[0]) }
  })
}

/** Build the steps of a lesson. `audio` is false when nothing can be played, so no question depends on sound. */
export function lessonSteps(course: Course, lesson: Lesson, audio: boolean): Exercise[] {
  const unit = course.units.find((u) => u.id === lesson.unitId)!
  const pool = unit.items.length ? unit.items : lesson.items
  const steps: Exercise[] = []
  const nth = unit.lessons.filter((l) => l.kind === lesson.kind).indexOf(lesson)
  switch (lesson.kind) {
    case 'letters': {
      const notes = unit.id === 'vowels' || unit.id === 'signs' ? (nth === 0 ? unit.notes : []) : unit.notes.slice(nth, nth + 1)
      steps.push(...notes.map((note): Exercise => ({ kind: 'note', note })))
      for (let i = 0; i < lesson.items.length; i += 3) {
        const part = lesson.items.slice(i, i + 3)
        steps.push(...part.map((item): Exercise => ({ kind: 'intro', item })))
        steps.push(...shuffle(part).map((x) => ex.read(x, lesson.items)))
        steps.push(ex.trace(part[0]))
      }
      steps.push(...sample(lesson.items, 3).map((x) => ex.recall(x, lesson.items)))
      if (audio) steps.push(...sample(lesson.items, 2).map((x) => ex.listen(x, lesson.items)))
      if (lesson.items.length > 2) steps.push(ex.match(lesson.items))
      return steps
    }
    case 'words': {
      for (let i = 0; i < lesson.items.length; i += 2) {
        const part = lesson.items.slice(i, i + 2)
        steps.push(...part.map((item): Exercise => ({ kind: 'intro', item })))
        steps.push(...shuffle(part).map((x) => ex.read(x, pool)))
      }
      steps.push(...sample(lesson.items, 3).map((x) => ex.recall(x, pool)))
      if (audio) steps.push(...sample(lesson.items, 2).map((x) => ex.listen(x, pool)))
      steps.push(ex.match(lesson.items))
      steps.push(...sample(lesson.items.filter((x) => canScramble(x, course)), 2).map((x) => ex.scramble(x, course)))
      steps.push(ex.type(sample(lesson.items, 1)[0]))
      return steps
    }
    case 'sentences': {
      const notes = [...unit.notes]
      lesson.items.forEach((item, i) => {
        if (notes.length && i % 2 === 0) steps.push({ kind: 'note', note: notes.shift()! })
        steps.push({ kind: 'intro', item }, canBuild(item) ? ex.build(item) : ex.recall(item, pool))
      })
      steps.push(...notes.map((note): Exercise => ({ kind: 'note', note })))
      steps.push(...shuffle(lesson.items).map((x) => ex.missing(x, pool)).filter((x) => !!x).slice(0, 2))
      steps.push(...sample(lesson.items, 2).map((x) => (audio ? ex.listen(x, pool) : ex.read(x, pool))))
      steps.push(ex.speak(sample(lesson.items, 1)[0]))
      return steps
    }
    case 'dialogue':
      return [...dialogueSteps(unit), ...sample(lesson.items.filter(canBuild), 2).map(ex.build), ...sample(unit.dialogue!.lines.filter((l) => l.me), 2).map((l) => ex.speak(l.item))]
    case 'reading':
      return readingSteps(unit)
    case 'check':
      return mixed(course, lesson.items, Math.min(12, lesson.items.length * 2), audio)
    case 'exam':
      return mixed(course, lesson.items, 24, audio)
  }
}

/** Graded questions only, spread across skills. Used by checks, level tests, revision and the daily mix. */
export function mixed(course: Course, items: Item[], count: number, audio: boolean, pool: Item[] = items): Exercise[] {
  const out: Exercise[] = []
  let order = shuffle(items)
  for (let n = 0; out.length < count && n < count * 3 && items.length; n++) {
    if (n && n % items.length === 0) order = shuffle(items)
    const step = question(order[n % items.length], n, course, pool, audio)
    if (step) out.push(step)
  }
  return out
}
function question(i: Item, n: number, course: Course, pool: Item[], audio: boolean): Exercise | undefined {
  const kinds: (() => Exercise | undefined)[] =
    i.kind === 'letter' ? [() => ex.read(i, pool), () => ex.recall(i, pool), () => (audio ? ex.listen(i, pool) : ex.read(i, pool))]
    : i.kind === 'word' ? [() => ex.recall(i, pool), () => ex.type(i), () => ex.read(i, pool), () => (canScramble(i, course) ? ex.scramble(i, course) : ex.recall(i, pool)), () => (audio ? ex.listen(i, pool) : ex.read(i, pool))]
    : [() => (canBuild(i) ? ex.build(i) : ex.read(i, pool)), () => ex.missing(i, pool) ?? ex.recall(i, pool), () => ex.read(i, pool), () => (audio ? ex.listen(i, pool) : ex.recall(i, pool))]
  return kinds[(n + Math.floor(Math.random() * 2)) % kinds.length]()
}

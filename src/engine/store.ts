import { useSyncExternalStore } from 'react'
import { COURSES } from '../content'
import { review, type Card } from './srs'
import type { Item, LangCode, Lesson, Skill, Unit } from './types'

export const PASS = 0.8
export const LESSON_PASS = 0.7

export interface LangState {
  /** Best first-try score per lesson, 0 to 1. */
  best: Record<string, number>
  /** Units the placement test showed the learner already knows. */
  placed: string[]
  cards: Record<string, Card>
  skills: Partial<Record<Skill, { right: number; total: number; recent: number[] }>>
  mistakes: { id: string; at: number }[]
  saved: string[]
  tests: { id: string; score: number; at: number }[]
}
export interface Flag { lang: LangCode; text: string; meaning: string; at: number }
export interface State {
  v: 1
  lang?: LangCode
  langs: Partial<Record<LangCode, LangState>>
  /** Questions answered per local day. */
  days: Record<string, number>
  flags: Flag[]
  settings: { translit: boolean; rate: number; textSize: number; goal: number; theme: 'system' | 'light' | 'dark'; streak: boolean }
}
const KEY = 'sill-progress'
export const blank = (): State => ({ v: 1, langs: {}, days: {}, flags: [], settings: { translit: true, rate: 0.85, textSize: 1, goal: 20, theme: 'system', streak: true } })
export const blankLang = (): LangState => ({ best: {}, placed: [], cards: {}, skills: {}, mistakes: [], saved: [], tests: [] })

export function isState(x: unknown): x is State {
  const s = x as State
  return !!s && s.v === 1 && typeof s.langs === 'object' && typeof s.days === 'object' && typeof s.settings === 'object'
}
function merge(s: State): State {
  const b = blank()
  const langs: State['langs'] = {}
  for (const [k, v] of Object.entries(s.langs)) if (k in COURSES) langs[k as LangCode] = { ...blankLang(), ...v }
  return { ...b, ...s, lang: s.lang && s.lang in COURSES ? s.lang : undefined, langs, flags: Array.isArray(s.flags) ? s.flags : [], settings: { ...b.settings, ...s.settings } }
}
function load(): State {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return isState(s) ? merge(s) : blank() } catch { return blank() }
}
let state = load()
let saveFailed = false
const subs = new Set<() => void>()
export function set(fn: (s: State) => State) {
  state = fn(state)
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false } catch { saveFailed = true }
  subs.forEach((f) => f())
}
// A second open tab must not overwrite this one's progress with stale data.
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); subs.forEach((f) => f()) } })
export const get = () => state
export const didSaveFail = () => saveFailed
export function useStore(): State { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state) }

export const langState = (s: State): LangState => (s.lang && s.langs[s.lang]) || blankLang()
function patch(fn: (l: LangState) => LangState) {
  set((s) => (s.lang ? { ...s, langs: { ...s.langs, [s.lang]: fn(langState(s)) } } : s))
}
export const setLang = (lang: LangCode) => set((s) => ({ ...s, lang, langs: { ...s.langs, [lang]: s.langs[lang] ?? blankLang() } }))
export const setSettings = (p: Partial<State['settings']>) => set((s) => ({ ...s, settings: { ...s.settings, ...p } }))
export const toggleSaved = (id: string) => patch((l) => ({ ...l, saved: l.saved.includes(id) ? l.saved.filter((x) => x !== id) : [...l.saved, id] }))
export const flag = (text: string, meaning: string) => set((s) => (s.lang ? { ...s, flags: [...s.flags, { lang: s.lang, text, meaning, at: Date.now() }] } : s))

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Record one graded answer: skill accuracy, revision schedule, mistake list and today's count. */
export function record(skill: Skill, items: Item[], correct: boolean, now = Date.now()) {
  patch((l) => {
    const sk = l.skills[skill] ?? { right: 0, total: 0, recent: [] }
    const cards = { ...l.cards }
    for (const i of items) cards[i.id] = review(cards[i.id], correct, now)
    const ids = new Set(items.map((i) => i.id))
    const mistakes = correct ? l.mistakes : [...l.mistakes.filter((m) => !ids.has(m.id)), ...items.map((i) => ({ id: i.id, at: now }))].slice(-60)
    return {
      ...l, cards, mistakes,
      skills: { ...l.skills, [skill]: { right: sk.right + Number(correct), total: sk.total + 1, recent: [...sk.recent, Number(correct)].slice(-30) } },
    }
  })
  set((s) => ({ ...s, days: { ...s.days, [dayKey(new Date(now))]: (s.days[dayKey(new Date(now))] ?? 0) + 1 } }))
}
export const clearMistake = (id: string) => patch((l) => ({ ...l, mistakes: l.mistakes.filter((m) => m.id !== id) }))
export function finishLesson(lesson: Lesson, score: number) {
  patch((l) => ({
    ...l, best: { ...l.best, [lesson.id]: Math.max(l.best[lesson.id] ?? 0, score) },
    tests: lesson.kind === 'check' || lesson.kind === 'exam' ? [...l.tests, { id: lesson.id, score, at: Date.now() }].slice(-50) : l.tests,
  }))
}
export const setPlaced = (ids: string[]) => patch((l) => ({ ...l, placed: ids }))
export function replaceState(next: State) { set(() => merge(next)) }

// What is open and what comes next.
export const lessonDone = (l: LangState, x: Lesson) => (l.best[x.id] ?? 0) >= (x.kind === 'check' || x.kind === 'exam' ? PASS : LESSON_PASS)
export const unitDone = (l: LangState, u: Unit) => l.placed.includes(u.id) || lessonDone(l, u.lessons[u.lessons.length - 1])
export function unitOpen(l: LangState, units: Unit[], i: number) { return i === 0 || unitDone(l, units[i - 1]) || unitDone(l, units[i]) }
export function nextLesson(l: LangState, units: Unit[]): { unit: Unit; lesson: Lesson } | undefined {
  const unit = units.find((u) => !unitDone(l, u))
  if (!unit) return undefined
  return { unit, lesson: unit.lessons.find((x) => !lessonDone(l, x)) ?? unit.lessons[unit.lessons.length - 1] }
}
export const dueIds = (l: LangState, now = Date.now()) =>
  Object.entries(l.cards).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id)
export function streak(days: Record<string, number>, today = new Date()): number {
  const d = new Date(today)
  let n = 0
  // Today still counts as open, so an unfinished day does not break the run.
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1)
  while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1) }
  return n
}

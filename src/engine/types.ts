export type LangCode = 'ta' | 'te' | 'ml' | 'kn'
export type Skill = 'reading' | 'writing' | 'listening' | 'speaking' | 'vocabulary' | 'grammar'
export const SKILLS: Skill[] = ['reading', 'writing', 'listening', 'speaking', 'vocabulary', 'grammar']

/** Anything a learner can study and revise: a letter, a word or a sentence. */
export interface Item {
  id: string
  kind: 'letter' | 'word' | 'sentence'
  /** Target script. */
  s: string
  /** Transliteration (a reading aid, generated from the script). */
  t: string
  /** Meaning. For letters, a sound hint. */
  en: string
  note?: string
  /** Everyday spoken form, when it differs from the written one. */
  spoken?: string
  /** Other accepted word orders. */
  alts?: string[]
  unitId: string
}
export interface Note { title: string; body: string }
export interface DialogueLine { me: boolean; item: Item }
export interface Dialogue { title: string; lines: DialogueLine[] }
export interface Reading {
  title: string
  script: string
  lines: Item[]
  questions: { q: string; options: string[] }[]
}
export interface Unit {
  id: string
  level: 'A0' | 'A1'
  title: string
  script: string
  goal: string
  items: Item[]
  words: Item[]
  sentences: Item[]
  notes: Note[]
  dialogue?: Dialogue
  reading?: Reading
  lessons: Lesson[]
}
export type LessonKind = 'letters' | 'words' | 'sentences' | 'dialogue' | 'reading' | 'check' | 'exam'
export interface Lesson { id: string; unitId: string; kind: LessonKind; title: string; items: Item[] }

export interface LetterGroup { title: string; letters: string; about: string }
export interface ScriptData {
  /** Consonant used to demonstrate vowel signs. */
  base: string
  vowels: string
  signs: string
  groups: LetterGroup[]
  /** Extra keys for the on-screen keyboard. */
  extra: string
  intro: Note[]
  hints?: Record<string, string>
}
export interface Course {
  code: LangCode
  name: string
  native: string
  bcp47: string
  where: string
  /** Set to true only after a proficient speaker has checked every line. */
  reviewed: boolean
  script: ScriptData
  units: Unit[]
}

export interface Option { label: string; script: boolean; item?: Item }
export type Exercise =
  | { kind: 'intro'; item: Item }
  | { kind: 'note'; note: Note }
  | {
      kind: 'choice'; skill: Skill; ask: string
      prompt?: string; promptScript?: boolean
      listen?: Item; context?: DialogueLine[]; passage?: Item[]
      options: Option[]; answer: number; item?: Item
    }
  | { kind: 'match'; skill: Skill; items: Item[] }
  | { kind: 'build'; skill: Skill; item: Item; tiles: string[] }
  | { kind: 'type'; skill: Skill; item: Item; listen?: boolean }
  | { kind: 'scramble'; skill: Skill; item: Item; tiles: string[] }
  | { kind: 'trace'; item: Item }
  | { kind: 'speak'; item: Item }
  | { kind: 'flash'; item: Item }

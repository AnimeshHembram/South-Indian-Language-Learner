import { cleanScript, transliterate } from './script'
import type { Item, LangCode, Unit } from './types'

/** Reads a course.txt file. The format is described in docs/EDITING-LESSONS.md. */
export function parseCourse(text: string, lang: LangCode): Unit[] {
  const units: Unit[] = []
  let unit: Unit | undefined
  let mode: 'items' | 'note' | 'dialogue' | 'reading' = 'items'
  let last: Item | undefined

  const item = (body: string, kind: Item['kind'], n: number): Item => {
    const eq = body.indexOf(' = ')
    if (eq < 0) throw new Error(`${lang}/course.txt line ${n}: expected "script = meaning"`)
    const s = cleanScript(body.slice(0, eq).trim())
    const [en, ...rest] = body.slice(eq + 3).split(' ; ')
    const info = rest.join(' ; ')
    const at = info.indexOf('spoken:')
    const note = (at < 0 ? info : info.slice(0, at)).trim()
    const spoken = at < 0 ? '' : cleanScript(info.slice(at + 7).trim())
    return {
      id: `${lang}:${kind[0]}:${s}`, kind, s, t: transliterate(s, lang), en: en.trim(), unitId: unit!.id,
      ...(note && { note }), ...(spoken && spoken !== s && { spoken }),
    }
  }

  text.split(/\r?\n/).forEach((raw, i) => {
    const n = i + 1
    const line = raw.trim()
    if (!line) return
    if (line.startsWith('== ')) {
      const [id, title, script, goal] = line.slice(3).split('|').map((x) => x.trim())
      if (!goal) throw new Error(`${lang}/course.txt line ${n}: a unit needs id | title | script | goal`)
      unit = { id, level: 'A1', title, script, goal, items: [], words: [], sentences: [], notes: [], lessons: [] }
      units.push(unit)
      mode = 'items'
      return
    }
    if (!unit) throw new Error(`${lang}/course.txt line ${n}: text before the first unit`)
    const mark = line.slice(0, 2)
    const body = line.slice(2)
    if (mark === '+ ') { last = item(body, 'word', n); unit.words.push(last); mode = 'items'; return }
    if (mark === '> ') { last = item(body, 'sentence', n); unit.sentences.push(last); mode = 'items'; return }
    if (mark === '~ ') { if (last) (last.alts ??= []).push(cleanScript(body)); return }
    if (mark === '! ') { unit.notes.push({ title: body, body: '' }); mode = 'note'; return }
    if (mark === '@ ') { unit.dialogue = { title: body, lines: [] }; mode = 'dialogue'; return }
    if (mark === '# ') {
      const [title, script] = body.split('|').map((x) => x.trim())
      unit.reading = { title, script, lines: [], questions: [] }
      mode = 'reading'
      return
    }
    if (mode === 'dialogue' && (mark === '- ' || mark === '* ')) {
      unit.dialogue!.lines.push({ me: mark === '* ', item: item(body, 'sentence', n) })
      return
    }
    if (mode === 'reading' && mark === '- ') { unit.reading!.lines.push(item(body, 'sentence', n)); return }
    if (mode === 'reading' && mark === '? ') {
      const eq = body.indexOf(' = ')
      unit.reading!.questions.push({ q: body.slice(0, eq), options: body.slice(eq + 3).split('|').map((x) => x.trim()) })
      return
    }
    if (mode === 'note') {
      const note = unit.notes[unit.notes.length - 1]
      note.body = note.body ? `${note.body}\n${line}` : line
      return
    }
    throw new Error(`${lang}/course.txt line ${n}: cannot read "${line}"`)
  })
  for (const u of units) u.items = [...u.words, ...u.sentences]
  return units
}

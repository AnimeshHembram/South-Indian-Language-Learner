import { useMemo, useState } from 'react'
import { COURSES, LANGS } from '../content'
import { ex, sample } from '../engine/exercises'
import { setLang, setPlaced } from '../engine/store'
import type { Exercise, LangCode } from '../engine/types'
import { Bar, Script } from './common'
import { StepView } from './Steps'

export function Welcome({ onReady }: { onReady: () => void }) {
  const [lang, pick] = useState<LangCode>()
  const [test, setTest] = useState(false)
  if (lang && test) return <Placement lang={lang} onDone={onReady} />
  if (lang) {
    const c = COURSES[lang]
    return (
      <main className="welcome">
        <h1>How much {c.name} do you know?</h1>
        <div className="starts">
          <button onClick={() => { setLang(lang); onReady() }}><b>I am new to it</b><span>Start with the first letters.</span></button>
          <button onClick={() => { setLang(lang); setTest(true) }}><b>I know some</b><span>Answer a few questions to find your starting point. Takes about 3 minutes.</span></button>
        </div>
        <button className="link" onClick={() => pick(undefined)}>Choose another language</button>
      </main>
    )
  }
  return (
    <main className="welcome">
      <h1>Which language do you want to learn?</h1>
      <p className="lead">From the first letter to real conversations. You can add another language later.</p>
      <div className="boards">
        {LANGS.map((l) => (
          <button key={l} className="board" onClick={() => pick(l)}>
            <Script lang={l} className="board-script">{COURSES[l].native}</Script>
            <span className="board-line">{COURSES[l].name}</span>
            <span className="board-line where">{COURSES[l].where}</span>
          </button>
        ))}
      </div>
    </main>
  )
}

/** Two questions per unit, a third to settle a split. Stops at the first unit the learner does not know. */
export function Placement({ lang, onDone }: { lang: LangCode; onDone: () => void }) {
  const course = COURSES[lang]
  const stages = useMemo(() => course.units.filter((u) => u.items.length).map((u) => ({
    unit: u,
    steps: sample(u.items, 3).map((i, k): Exercise => (k % 2 ? ex.recall(i, u.items) : ex.read(i, u.items))),
  })), [course])
  const [stage, setStage] = useState(0)
  const [q, setQ] = useState(0)
  const [right, setRight] = useState(0)
  const [end, setEnd] = useState<number>()

  const finish = (known: number) => {
    const ids = stages.slice(0, known).map((s) => s.unit.id)
    // A level test counts as passed when every unit of that level is known.
    for (const level of ['A0', 'A1'] as const) if (stages.filter((s) => s.unit.level === level).every((s) => ids.includes(s.unit.id))) ids.push(`exam${level}`)
    setPlaced(ids)
    setEnd(known)
  }
  const answer = (ok: boolean) => {
    const r = right + Number(ok), n = q + 1
    if (r === 2) { if (stage + 1 === stages.length) { finish(stages.length); return } setStage(stage + 1); setQ(0); setRight(0) }
    else if (n - r === 2) finish(stage)
    else { setQ(n); setRight(r) }
  }
  if (end !== undefined) {
    const start = stages[end]?.unit
    return (
      <main className="welcome">
        <h1>{start ? `Start at "${start.title}"` : 'You know everything here so far'}</h1>
        <p className="lead">{end === 0 ? 'Beginning with the letters will give you the firmest footing.' : `You showed that you know ${end} of ${stages.length} units. They stay open if you want to go back to them.`}</p>
        <button className="primary" autoFocus onClick={onDone}>Go to my course</button>
      </main>
    )
  }
  return (
    <main className="player">
      <header><Bar value={stage / stages.length} label="Placement test" /></header>
      <StepView key={`${stage}.${q}`} step={stages[stage].steps[q]} course={course} answered={false} onAnswer={(r) => setTimeout(() => answer(r.ok), 500)} onDone={() => {}} />
      <button className="link center" onClick={() => answer(false)}>I don't know</button>
    </main>
  )
}

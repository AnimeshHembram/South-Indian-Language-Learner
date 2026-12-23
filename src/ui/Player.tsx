import { useEffect, useRef, useState } from 'react'
import { COURSES } from '../content'
import { finishLesson, flag, LESSON_PASS, PASS, record } from '../engine/store'
import type { Exercise, Item, LangCode, Lesson } from '../engine/types'
import { Bar, Icon, ItemNotes, Script } from './common'
import { StepView, type Result } from './Steps'

export interface Session { title: string; steps: Exercise[]; lesson?: Lesson; seconds?: number; done?: () => void }
type Queued = { step: Exercise; again?: boolean }

const itemsOf = (s: Exercise): Item[] => (s.kind === 'match' ? s.items : 'item' in s && s.item ? [s.item] : [])

export function Player({ session, lang, onClose, onAgain }: { session: Session; lang: LangCode; onClose: () => void; onAgain?: () => void }) {
  const course = COURSES[lang]
  const [queue, setQueue] = useState<Queued[]>(() => session.steps.map((step) => ({ step })))
  const [at, setAt] = useState(0)
  const [result, setResult] = useState<Result>()
  const [first, setFirst] = useState({ right: 0, total: 0 })
  const [missed, setMissed] = useState<Item[]>([])
  const [left, setLeft] = useState(session.seconds ?? 0)
  const [flagged, setFlagged] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const next = useRef<HTMLButtonElement>(null)
  const now = queue[at]
  const over = !now || (!!session.seconds && left <= 0)

  // The clock stops while an explanation is on screen, so reading it costs nothing.
  useEffect(() => {
    if (!session.seconds || over || result) return
    const t = setInterval(() => setLeft((x) => x - 1), 1000)
    return () => clearInterval(t)
  }, [session.seconds, over, result])
  useEffect(() => { if (result) next.current?.focus({ preventScroll: true }) }, [result])

  const score = first.total ? first.right / first.total : 1
  const saved = useRef(false)
  useEffect(() => {
    if (!over || saved.current) return
    saved.current = true
    if (session.lesson) finishLesson(session.lesson, score)
    session.done?.()
  }, [over, score, session])

  const answer = (r: Result) => {
    if (result) return
    setResult(r)
    const s = now.step
    if (!('skill' in s)) return
    if (now.again) return
    record(s.skill, r.ok || s.kind !== 'match' ? itemsOf(s) : [], r.ok)
    setFirst((f) => ({ right: f.right + Number(r.ok), total: f.total + 1 }))
    if (!r.ok) {
      setMissed((m) => [...m.filter((x) => !itemsOf(s).includes(x)), ...(s.kind === 'match' ? [] : itemsOf(s))])
      if (!session.seconds && session.lesson?.kind !== 'exam' && session.lesson?.kind !== 'check') setQueue((q) => [...q, { step: s, again: true }])
    }
  }
  const advance = () => { setResult(undefined); setFlagged(false); setAt((x) => x + 1); window.scrollTo(0, 0) }

  if (over) {
    const need = session.lesson ? (session.lesson.kind === 'check' || session.lesson.kind === 'exam' ? PASS : LESSON_PASS) : 0
    const passed = score >= need
    const exam = session.lesson?.kind === 'check' || session.lesson?.kind === 'exam'
    return (
      <main className="player finish">
        <div className="step">
          <h1>{!session.lesson ? 'Practice finished' : passed ? (exam ? 'Passed' : 'Lesson complete') : 'Not there yet'}</h1>
          {first.total > 0 && <p className="lead">{first.right} of {first.total} right on the first try{session.lesson && !passed ? `. You need ${Math.round(need * 100)}% to move on.` : '.'}</p>}
          {missed.length > 0 && <section><h2>Worth another look</h2><ul className="plain">{missed.map((i) => <li key={i.id}><Script lang={lang}>{i.s}</Script> <span>{i.t}</span> <span className="quiet">{i.kind === 'letter' ? '' : i.en}</span></li>)}</ul><p className="quiet">These are now in your revision list.</p></section>}
          <div className="row">
            {onAgain && <button className={passed ? '' : 'primary'} onClick={onAgain}>{passed ? 'Go again' : 'Try again'}</button>}
            <button className={passed ? 'primary' : ''} autoFocus onClick={onClose}>Done</button>
          </div>
        </div>
      </main>
    )
  }
  const item = itemsOf(now.step)[0]
  return (
    <main className="player">
      <header>
        <button className="round" aria-label="Leave" onClick={() => (at === 0 ? onClose() : setLeaving(true))}><Icon name="close" /></button>
        {session.seconds ? <b className="clock">{left} s</b> : <Bar value={at / queue.length} label={session.title} />}
      </header>
      {leaving && <div className="leave" role="alertdialog" aria-label="Leave lesson"><p>Leave now? Your answers count toward revision, but {session.lesson ? 'this lesson will start over.' : 'this round will end.'}</p><button onClick={() => setLeaving(false)} autoFocus>Stay</button><button className="primary" onClick={onClose}>Leave</button></div>}
      {now.again && !result && <p className="again">One more try at this</p>}
      <StepView key={at} step={now.step} course={course} answered={!!result} onAnswer={answer} onDone={advance} />
      {result && (
        <footer className={result.ok ? 'good' : 'bad'} role="status">
          <div>
            <b>{result.ok ? 'Correct' : 'Not quite'}</b>
            {result.message && <p>{result.message}</p>}
            {item && now.step.kind !== 'match' && item.kind !== 'letter' && <ItemNotes item={item} lang={lang} />}
            {item && <button className="link" disabled={flagged} onClick={() => { flag(item.s, item.en); setFlagged(true) }}>{flagged ? 'Reported. Find it in Settings.' : 'Report a mistake in this lesson'}</button>}
          </div>
          <button ref={next} className="primary" onClick={advance}>Continue</button>
        </footer>
      )}
    </main>
  )
}

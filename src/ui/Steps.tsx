import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { canPlay, play, stop } from '../engine/audio'
import { checkOrder, checkTyped } from '../engine/check'
import { shuffle } from '../engine/exercises'
import { record, useStore } from '../engine/store'
import type { Course, Exercise, Item } from '../engine/types'
import { Board, Icon, ItemNotes, Play, Rich, Save, Script } from './common'

export interface Result { ok: boolean; message?: string; item?: Item }
interface Props<K extends Exercise['kind']> {
  step: Extract<Exercise, { kind: K }>
  course: Course
  answered: boolean
  onAnswer: (r: Result) => void
  onDone: () => void
}
type Any = Omit<Props<Exercise['kind']>, 'step'> & { step: Exercise }

export function StepView(p: Any) {
  switch (p.step.kind) {
    case 'intro': return <Intro {...p} step={p.step} />
    case 'note': return <NoteStep {...p} step={p.step} />
    case 'choice': return <Choice {...p} step={p.step} />
    case 'match': return <Match {...p} step={p.step} />
    case 'build': case 'scramble': return <Tiles {...p} step={p.step} />
    case 'type': return <Typing {...p} step={p.step} />
    case 'trace': return <Trace {...p} step={p.step} />
    case 'speak': return <Speak {...p} step={p.step} />
    case 'flash': return <Flash {...p} step={p.step} />
  }
}

function useAutoplay(item: Item | undefined, course: Course) {
  useEffect(() => {
    if (item) play(item, course.code)
    return stop
  }, [item, course.code])
}
const useTranslit = () => useStore().settings.translit

function Intro({ step: { item }, course, onDone }: Props<'intro'>) {
  useAutoplay(item, course)
  return (
    <div className="step">
      <h2>{item.kind === 'letter' ? 'New letter' : item.kind === 'word' ? 'New word' : 'New sentence'}</h2>
      <Board s={item.s} t={item.t} en={item.en} lang={course.code} />
      <div className="row"><Play item={item} lang={course.code} big /><Play item={item} lang={course.code} slow big /><Save item={item} /></div>
      <ItemNotes item={item} lang={course.code} />
      <button className="primary" autoFocus onClick={onDone}>Continue</button>
    </div>
  )
}
function NoteStep({ step: { note }, course, onDone }: Props<'note'>) {
  return (
    <div className="step">
      <article className="note"><h2>{note.title}</h2><p><Rich text={note.body} lang={course.code} /></p></article>
      <button className="primary" autoFocus onClick={onDone}>Continue</button>
    </div>
  )
}

function Choice({ step, course, answered, onAnswer }: Props<'choice'>) {
  const [picked, setPicked] = useState<number>()
  const translit = useTranslit()
  useAutoplay(step.listen, course)
  const pick = (i: number) => {
    if (answered || picked !== undefined) return
    setPicked(i)
    const ok = i === step.answer
    const chosen = step.options[i].item
    const right = step.options[step.answer]
    const label = (o: typeof right) => (o.script && o.item && o.item.kind !== 'letter' ? `${o.label} means "${o.item.en}"` : o.item && o.item.kind !== 'letter' ? `"${o.label}" is ${o.item.s}` : o.item ? `${o.item.s} sounds like "${o.item.t}"` : `The answer is ${o.label}`)
    onAnswer({ ok, item: step.item, message: ok ? undefined : chosen ? `${label(right)}. You chose ${chosen.s}, ${chosen.kind === 'letter' ? `"${chosen.t}"` : `"${chosen.en}"`}.` : `${label(right)}.` })
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= step.options.length) pick(n - 1) }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const prompt = step.promptScript && step.prompt
  return (
    <div className="step">
      <h2>{step.ask}</h2>
      {step.passage && (
        <div className="passage">{step.passage.map((l) => <p key={l.id}><Script lang={course.code}>{l.s}</Script><Play item={l} lang={course.code} /></p>)}</div>
      )}
      {step.context && step.context.length > 0 && (
        <ol className="talk">{step.context.map((l, i) => (
          <li key={i} className={l.me ? 'me' : ''}><Script lang={course.code}>{l.item.s}</Script><small>{translit && <>{l.item.t}<br /></>}{l.item.en}</small></li>
        ))}</ol>
      )}
      {step.listen && <div className="row"><Play item={step.listen} lang={course.code} big /><Play item={step.listen} lang={course.code} slow big /></div>}
      {prompt && <Board s={prompt} lang={course.code} t={translit && step.item?.kind !== 'letter' && !prompt.includes('_') ? step.item?.t : undefined} />}
      {step.prompt && !step.promptScript && <p className="prompt">{step.prompt}</p>}
      <div className={`options ${step.options.every((o) => [...o.label].length < 5) ? 'tight' : ''}`}>
        {step.options.map((o, i) => (
          <button key={i} disabled={answered} onClick={() => pick(i)}
            className={answered || picked !== undefined ? (i === step.answer ? 'right' : i === picked ? 'wrong' : 'dim') : ''}>
            {o.script ? <Script lang={course.code}>{o.label}</Script> : <span>{o.label}</span>}
            {o.script && translit && o.item && o.item.kind !== 'letter' && <small>{o.item.t}</small>}
          </button>
        ))}
      </div>
    </div>
  )
}

function Match({ step, course, answered, onAnswer }: Props<'match'>) {
  const left = useMemo(() => shuffle(step.items), [step])
  const right = useMemo(() => shuffle(step.items), [step])
  const [a, setA] = useState<string>()
  const [b, setB] = useState<string>()
  const [done, setDone] = useState<string[]>([])
  const [miss, setMiss] = useState<string[]>([])
  const [slips, setSlips] = useState<string[]>([])
  const choose = (side: 'a' | 'b', id: string) => {
    const x = side === 'a' ? id : a
    const y = side === 'b' ? id : b
    setMiss([])
    if (!x || !y) { setA(x); setB(y); return }
    setA(undefined); setB(undefined)
    if (x !== y) { setMiss([x, y]); setSlips((s) => [...new Set([...s, x])]); return }
    const next = [...done, x]
    setDone(next)
    if (next.length === step.items.length) {
      const missed = step.items.filter((i) => slips.includes(i.id))
      onAnswer({ ok: missed.length === 0, message: missed.length ? `Look again at ${missed.map((i) => `${i.s} (${i.kind === 'letter' ? i.t : i.en})`).join(', ')}.` : undefined })
    }
  }
  const cls = (id: string, on?: string) => (done.includes(id) ? 'right' : miss.includes(id) ? 'wrong' : on === id ? 'on' : '')
  return (
    <div className="step">
      <h2>Match the pairs</h2>
      <div className="match">
        <div>{left.map((i) => <button key={i.id} disabled={answered || done.includes(i.id)} aria-pressed={a === i.id} className={cls(i.id, a)} onClick={() => choose('a', i.id)}><Script lang={course.code}>{i.s}</Script></button>)}</div>
        <div>{right.map((i) => <button key={i.id} disabled={answered || done.includes(i.id)} aria-pressed={b === i.id} className={cls(i.id, b)} onClick={() => choose('b', i.id)}>{i.kind === 'letter' ? i.t : i.en}</button>)}</div>
      </div>
    </div>
  )
}

function Tiles({ step, course, answered, onAnswer }: Props<'build' | 'scramble'>) {
  const [picked, setPicked] = useState<number[]>([])
  const word = step.kind === 'scramble'
  const check = () => {
    const parts = picked.map((i) => step.tiles[i])
    if (word) {
      const ok = parts.join('') === step.item.s
      onAnswer({ ok, item: step.item, message: ok ? undefined : `The word is ${step.item.s}, ${step.item.t}.` })
      return
    }
    const ok = checkOrder(parts, step.item)
    onAnswer({ ok, item: step.item, message: ok ? undefined : `The usual order is: ${step.item.s} (${step.item.t}). Word order can move for emphasis, so yours may still be understood, but learn this one first.` })
  }
  return (
    <div className="step">
      <h2>{word ? 'Put the word together' : 'Build the sentence'}</h2>
      <p className="prompt">{step.item.en}</p>
      <div className={`tray ${word ? 'joined' : ''}`} aria-label="Your answer">
        {picked.map((i, k) => <button key={i} disabled={answered} onClick={() => setPicked(picked.filter((_, x) => x !== k))}><Script lang={course.code}>{step.tiles[i]}</Script></button>)}
      </div>
      <div className="tiles">
        {step.tiles.map((t, i) => <button key={i} disabled={answered || picked.includes(i)} className={picked.includes(i) ? 'used' : ''} onClick={() => setPicked([...picked, i])}><Script lang={course.code}>{t}</Script></button>)}
      </div>
      {!answered && <button className="primary" disabled={picked.length !== step.tiles.length} onClick={check}>Check</button>}
    </div>
  )
}

export function Keyboard({ course, onKey }: { course: Course; onKey: (k: string | null) => void }) {
  const [tab, setTab] = useState<'cons' | 'vowels'>('cons')
  const sc = course.script
  const keys = tab === 'cons' ? sc.groups.flatMap((g) => [...g.letters]) : [...sc.vowels]
  return (
    <div className="keyboard" onMouseDown={(e) => e.preventDefault()}>
      <div className="keys signs">{[...sc.signs, ...sc.extra].map((k) => <button type="button" key={k} onClick={() => onKey(k)} aria-label={`Sign ${k}`}><Script lang={course.code}>{'\u25cc' + k}</Script></button>)}</div>
      <div className="keys">{keys.map((k) => <button type="button" key={k} onClick={() => onKey(k)}><Script lang={course.code}>{k}</Script></button>)}</div>
      <div className="keys wide">
        <button type="button" onClick={() => setTab(tab === 'cons' ? 'vowels' : 'cons')}>{tab === 'cons' ? 'Vowels' : 'Consonants'}</button>
        <button type="button" onClick={() => onKey(' ')}>Space</button>
        <button type="button" onClick={() => onKey(null)} aria-label="Delete"><Icon name="back" /></button>
      </div>
    </div>
  )
}
function Typing({ step, course, answered, onAnswer }: Props<'type'>) {
  const [text, setText] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const listen = step.listen && canPlay(course.code, step.item)
  useAutoplay(listen ? step.item : undefined, course)
  const insert = (k: string | null) => {
    const el = input.current!
    const a = el.selectionStart ?? text.length, b = el.selectionEnd ?? a
    const from = k === null && a === b ? Math.max(0, a - 1) : a
    const at = from + (k?.length ?? 0)
    setText(text.slice(0, from) + (k ?? '') + text.slice(b))
    requestAnimationFrame(() => el.setSelectionRange(at, at))
  }
  const check = () => {
    const v = checkTyped(text, step.item)
    const full = `${step.item.s} (${step.item.t})`
    onAnswer({
      ok: v === 'correct' || v === 'translit', item: step.item,
      message: v === 'translit' ? `Right sound. In ${course.name} script it is ${step.item.s}. Try the script next time.` : v === 'close' ? `Very close, one character is off. It is ${full}.` : v === 'wrong' ? `It is ${full}.` : undefined,
    })
  }
  return (
    <form className="step" onSubmit={(e) => { e.preventDefault(); if (!answered && text.trim()) check() }}>
      <h2>{listen ? 'Type what you hear' : `Write it in ${course.name}`}</h2>
      {listen ? <div className="row"><Play item={step.item} lang={course.code} big /><Play item={step.item} lang={course.code} slow big /></div> : <p className="prompt">{step.item.en}</p>}
      <input ref={input} className="answer script" lang={course.code} value={text} readOnly={answered} onChange={(e) => setText(e.target.value)} aria-label={`Your answer in ${course.name}`} autoComplete="off" autoCapitalize="off" spellCheck={false} />
      {!answered && <Keyboard course={course} onKey={insert} />}
      {!answered && <button className="primary" disabled={!text.trim()}>Check</button>}
    </form>
  )
}

const SIZE = 300
function drawGlyph(ctx: CanvasRenderingContext2D, s: string, color: string) {
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  let size = 200
  const font = () => { ctx.font = `500 ${size}px ${getComputedStyle(document.body).fontFamily}` }
  font()
  let m = ctx.measureText(s)
  const w = () => m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = () => m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
  size *= Math.min(230 / w(), 230 / h(), 1.3)
  font()
  m = ctx.measureText(s)
  ctx.fillText(s, (SIZE - w()) / 2 + m.actualBoundingBoxLeft, (SIZE - h()) / 2 + m.actualBoundingBoxAscent)
}
function Trace({ step: { item }, course, onDone }: Props<'trace'>) {
  const ghost = useRef<HTMLCanvasElement>(null)
  const ink = useRef<HTMLCanvasElement>(null)
  const [drawn, setDrawn] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>()
  useEffect(() => {
    let live = true
    // Wait for the script font, or the outline would come from a fallback.
    void document.fonts.load('500 200px "Anek Script"', item.s).finally(() => { if (live) drawGlyph(ghost.current!.getContext('2d')!, item.s, '#9aa5a8') })
    return () => { live = false }
  }, [item])
  const at = (e: PointerEvent) => { const r = ink.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE] as const }
  const down = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const c = ink.current!.getContext('2d')!
    c.lineWidth = 16; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = getComputedStyle(ink.current!).color
    c.beginPath(); c.moveTo(...at(e)); c.lineTo(...at(e)); c.stroke()
    setDrawn(true); setMsg(undefined)
  }
  const move = (e: PointerEvent) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const c = ink.current!.getContext('2d')!; c.lineTo(...at(e)); c.stroke() }
  const clear = () => { ink.current!.getContext('2d')!.clearRect(0, 0, SIZE, SIZE); setDrawn(false); setMsg(undefined) }
  const check = () => {
    const g = ghost.current!.getContext('2d')!.getImageData(0, 0, SIZE, SIZE).data
    const k = ink.current!.getContext('2d')!.getImageData(0, 0, SIZE, SIZE).data
    const N = SIZE / 6
    const grid = (d: Uint8ClampedArray) => { const out = new Uint8Array(N * N); for (let i = 3; i < d.length; i += 4) if (d[i] > 100) { const p = (i - 3) / 4; out[Math.floor(Math.floor(p / SIZE) / 6) * N + Math.floor((p % SIZE) / 6)] = 1 } return out }
    const G = grid(g), K = grid(k)
    const near = (m: Uint8Array, i: number) => { const x = i % N, y = Math.floor(i / N); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (m[(y + dy) * N + x + dx]) return true; return false }
    let gn = 0, hit = 0, kn = 0, stray = 0
    for (let i = 0; i < N * N; i++) { if (G[i]) { gn++; if (near(K, i)) hit++ } if (K[i]) { kn++; if (!near(G, i)) stray++ } }
    const cover = hit / gn, out = stray / Math.max(1, kn)
    const ok = cover > 0.75 && out < 0.2
    record('writing', [], ok)
    setMsg({ ok, text: ok ? 'Good, your line follows the letter.' : cover <= 0.75 ? 'Part of the letter is not covered yet. Clear and try again, or move on.' : 'Some of your line leaves the letter. Clear and try again, or move on.' })
  }
  return (
    <div className="step">
      <h2>Trace <Script lang={course.code}>{item.s}</Script> <span className="quiet">{item.t}</span></h2>
      <div className="pad">
        <canvas ref={ghost} width={SIZE} height={SIZE} aria-hidden="true" />
        <canvas ref={ink} width={SIZE} height={SIZE} aria-label={`Drawing area for ${item.t}`} onPointerDown={down} onPointerMove={move} />
      </div>
      <p className={`hint ${msg?.ok ? 'good' : ''}`} role="status">{msg?.text ?? 'Draw over the grey letter with your finger, pen or mouse. This checks the shape, not the stroke order.'}</p>
      <div className="row">
        <button onClick={clear} disabled={!drawn}>Clear</button>
        {drawn && !msg ? <button className="primary" onClick={check}>Check</button> : <button className="primary" onClick={onDone}>{msg ? 'Continue' : 'Skip'}</button>}
      </div>
    </div>
  )
}

function Speak({ step: { item }, course, onDone }: Props<'speak'>) {
  const [state, setState] = useState<'idle' | 'recording' | 'done' | 'blocked'>('idle')
  const [url, setUrl] = useState<string>()
  const rec = useRef<MediaRecorder>(undefined)
  const alive = useRef(true)
  useAutoplay(item, course)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; if (rec.current?.state === 'recording') rec.current.stop() }
  }, [])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  const start = async () => {
    stop()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return }
      const r = new MediaRecorder(stream)
      const parts: Blob[] = []
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); if (alive.current) { setUrl(URL.createObjectURL(new Blob(parts, { type: r.mimeType }))); setState('done') } }
      rec.current = r
      r.start()
      setState('recording')
    } catch { setState('blocked') }
  }
  const rate = (ok: boolean) => { record('speaking', [], ok); onDone() }
  const model = canPlay(course.code, item)
  return (
    <div className="step">
      <h2>Say it aloud</h2>
      <Board s={item.s} t={item.t} en={item.en} lang={course.code} />
      <div className="row">
        <Play item={item} lang={course.code} big /><Play item={item} lang={course.code} slow big />
        {state === 'recording' ? <button className="recording" onClick={() => rec.current?.stop()}><Icon name="mic" /> Stop</button> : <button onClick={start}><Icon name="mic" /> {url ? 'Record again' : 'Record'}</button>}
      </div>
      {url && <audio controls src={url} aria-label="Your recording" />}
      <p className="hint">{state === 'blocked' ? 'The microphone is not available. Allow it in your browser settings, or say the line aloud without recording.' : model ? 'Listen, record yourself, then compare. Your recording stays on this device and is deleted when you move on.' : 'No voice for this language is installed here, so use the reading line as your guide.'}</p>
      <p><b>How did it go?</b> You are the judge here; the app does not score pronunciation.</p>
      <div className="row"><button onClick={() => rate(false)}>Needs more practice</button><button className="primary" onClick={() => rate(true)}>Sounded close</button></div>
    </div>
  )
}
function Flash({ step: { item }, course, onDone }: Props<'flash'>) {
  const [open, setOpen] = useState(false)
  const rate = (ok: boolean) => { record(item.kind === 'letter' ? 'reading' : 'vocabulary', [item], ok); onDone() }
  return (
    <div className="step">
      <h2>{item.kind === 'letter' ? 'What sound is this?' : 'Do you remember this?'}</h2>
      <Board s={item.s} lang={course.code} t={open ? item.t : undefined} en={open ? item.en : undefined} />
      {open ? <>
        <div className="row"><Play item={item} lang={course.code} big /><Save item={item} /></div>
        <ItemNotes item={item} lang={course.code} />
        <div className="row"><button onClick={() => rate(false)}>Forgot</button><button className="primary" autoFocus onClick={() => rate(true)}>Remembered</button></div>
      </> : <button className="primary" autoFocus onClick={() => { setOpen(true); play(item, course.code) }}>Show answer</button>}
    </div>
  )
}

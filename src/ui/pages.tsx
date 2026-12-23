import { useMemo, useRef, useState } from 'react'
import { allItems, COURSES, LANGS } from '../content'
import { canPlay, play, useAudio, voiceFor } from '../engine/audio'
import { loosen, normalize } from '../engine/check'
import { canBuild, canScramble, dialogueSteps, ex, lessonSteps, mixed, readingSteps, sample } from '../engine/exercises'
import { install, useInstall } from '../engine/install'
import { blank, dayKey, didSaveFail, dueIds, get, isState, langState, lessonDone, nextLesson, replaceState, set, setLang, setSettings, streak, unitDone, unitOpen, useStore, type LangState } from '../engine/store'
import { SKILLS, type Course, type Exercise, type Item, type Lesson, type Skill, type Unit } from '../engine/types'
import { Bar, Board, Icon, ItemNotes, Play, Rich, Save, Script } from './common'
import type { Session } from './Player'

export type Start = (make: () => Session) => void
interface PageProps { course: Course; start: Start; go: (page: string) => void }

const sound = (c: Course) => canPlay(c.code)
export const lessonSession = (course: Course, lesson: Lesson) => (): Session => ({ title: lesson.title, lesson, steps: lessonSteps(course, lesson, sound(course)) })

/** What to practise with: things already met, or the open units when that is too little. */
function pool(course: Course, l: LangState): Item[] {
  const all = allItems(course.code)
  const met = Object.keys(l.cards).map((id) => all.get(id)).filter((x): x is Item => !!x)
  const open = course.units.filter((_, i) => unitOpen(l, course.units, i)).flatMap((u) => u.items)
  return met.length >= 8 ? met : [...new Map([...met, ...open].map((i) => [i.id, i])).values()]
}
function reviewSession(course: Course, l: LangState): Session {
  const all = allItems(course.code)
  const items = dueIds(l).map((id) => all.get(id)).filter((x): x is Item => !!x).slice(0, 15)
  return { title: 'Revision', steps: mixed(course, items, items.length, sound(course), [...all.values()]) }
}

function SoundNotice({ course }: { course: Course }) {
  useAudio()
  if (canPlay(course.code)) return null
  return <p className="notice"><Icon name="sound" /><span>This device has no {course.name} voice, so listening questions are left out. Microsoft Edge on a PC includes one. On Android, install {course.name} in Google's text-to-speech settings.</span></p>
}

export function Home({ course, start, go }: PageProps) {
  const s = useStore()
  const l = langState(s)
  useAudio()
  const next = nextLesson(l, course.units)
  const due = dueIds(l).length
  const today = s.days[dayKey()] ?? 0
  const run = streak(s.days)
  const began = Object.keys(l.best).length > 0
  return (
    <div className="page home">
      <section className="hero">
        {next ? <>
          <Board s={next.unit.script} lang={course.code} t={next.unit.title} en={next.unit.goal} />
          <div className="hero-act">
            <h1>{next.lesson.title}</h1>
            <p>{next.unit.level}, lesson {next.unit.lessons.indexOf(next.lesson) + 1} of {next.unit.lessons.length} in this unit</p>
            <button className="primary large" onClick={() => start(lessonSession(course, next.lesson))}>{began ? 'Continue' : 'Start learning'}</button>
          </div>
        </> : <div className="hero-act"><h1>You have finished every lesson so far</h1><p>Keep what you know with revision.</p></div>}
      </section>
      <SoundNotice course={course} />
      <div className="duo">
        <section>
          <h2>Revision</h2>
          <p>{due ? `${due} ${due === 1 ? 'item is' : 'items are'} ready to review.` : began ? 'Nothing is due. Reviewing at the right time is what makes words stick.' : 'Letters and words you learn come back here just before you forget them.'}</p>
          <button disabled={!due} onClick={() => start(() => reviewSession(course, l))}>Review now</button>
        </section>
        <section>
          <h2>Today</h2>
          <Bar value={Math.min(1, today / s.settings.goal)} label="Daily goal" />
          <p>{today >= s.settings.goal ? `Goal reached with ${today} answers.` : `${today} of ${s.settings.goal} answers.`}{s.settings.streak && run > 1 ? ` ${run} days in a row.` : ''}</p>
          <button onClick={() => start(() => ({ title: 'Quick mix', steps: mixed(course, pool(course, l), 10, sound(course)) }))}>Practise for 2 minutes</button>
        </section>
      </div>
      {l.mistakes.length > 0 && <p><button className="link" onClick={() => go('practice')}>You have {l.mistakes.length} recent {l.mistakes.length === 1 ? 'mistake' : 'mistakes'} to work on</button></p>}
    </div>
  )
}

export function Learn({ course, start }: PageProps) {
  const l = langState(useStore())
  const current = nextLesson(l, course.units)?.unit.id
  const [open, setOpen] = useState<string | undefined>(current)
  const LEVELS: [string, string][] = [['A0', 'The script and its sounds'], ['A1', 'First words and sentences']]
  return (
    <div className="page">
      <h1>{course.name} course</h1>
      {LEVELS.map(([level, about]) => (
        <section key={level} className="level">
          <h2>{level} <span className="quiet">{about}</span></h2>
          <ol className="route">
            {course.units.map((u, i) => u.level === level && (
              <Stop key={u.id} unit={u} course={course} l={l} isOpen={unitOpen(l, course.units, i)} expanded={open === u.id} current={current === u.id}
                toggle={() => setOpen(open === u.id ? undefined : u.id)} start={start} />
            ))}
          </ol>
        </section>
      ))}
      <section className="level later">
        <h2>Still to come</h2>
        <p>A2 (daily situations), B1 (routine conversation), B2 (opinions and detail) and C1 to C2 (advanced) are planned. Their lessons are not written yet.</p>
      </section>
    </div>
  )
}
function Stop({ unit, course, l, isOpen, expanded, current, toggle, start }: { unit: Unit; course: Course; l: LangState; isOpen: boolean; expanded: boolean; current: boolean; toggle: () => void; start: Start }) {
  const done = unitDone(l, unit)
  const n = unit.lessons.filter((x) => lessonDone(l, x)).length
  return (
    <li className={`${done ? 'done' : ''} ${current ? 'current' : ''}`}>
      <button className="stop" disabled={!isOpen} aria-expanded={isOpen ? expanded : undefined} onClick={toggle}>
        <Script lang={course.code} className="stop-script">{unit.script}</Script>
        <span><b>{unit.title}</b><small>{isOpen ? unit.goal : 'Pass the unit before this one to open it'}</small></span>
        <span className="stop-state">{!isOpen ? <Icon name="lock" /> : done ? <><Icon name="check" /><span className="sr">Passed</span></> : <small>{n}/{unit.lessons.length}</small>}</span>
      </button>
      {isOpen && expanded && (
        <ul className="lessons">
          {unit.lessons.map((x) => {
            const best = l.best[x.id]
            return <li key={x.id}><button onClick={() => start(lessonSession(course, x))}><span>{x.title}{x.kind === 'check' && !done && <small>Already know this? Pass it to move on.</small>}</span><small>{best === undefined ? 'Start' : `Best ${Math.round(best * 100)}%`}{lessonDone(l, x) && <Icon name="check" />}</small></button></li>
          })}
        </ul>
      )}
    </li>
  )
}

export function Practice({ course, start }: PageProps) {
  const l = langState(useStore())
  useAudio()
  const has = sound(course)
  const items = useMemo(() => pool(course, l), [course, l])
  const words = items.filter((i) => i.kind === 'word')
  const sentences = items.filter((i) => i.kind === 'sentence')
  const all = [...allItems(course.code).values()]
  const run = (title: string, steps: () => Exercise[], seconds?: number) => () => start(() => ({ title, steps: steps(), seconds }))
  const wp = words.length ? words : items
  const mistakes = l.mistakes.map((m) => allItems(course.code).get(m.id)).filter((x): x is Item => !!x)
  const fewWords = words.length < 4 && 'Opens with your first words'
  const fewSent = sentences.length < 2 && 'Opens with your first sentences'
  const noSound = !has && `Needs a ${course.name} voice`
  type Act = [title: string, about: string, blocked: string | false, go: () => void]
  const groups: [string, Act[]][] = [
    ['Remember', [
      ['Revision', `${dueIds(l).length} due now`, !dueIds(l).length && 'Nothing due right now', () => start(() => reviewSession(course, l))],
      ['Mistakes', `${mistakes.length} to fix`, !mistakes.length && 'No mistakes to fix', run('Mistakes', () => mixed(course, sample(mistakes, 12), Math.min(12, mistakes.length), has, all))],
      ['Flashcards', 'See it, recall it, check yourself', false, run('Flashcards', () => sample(items, 12).map(ex.flash))],
      ['Quick mix', 'Ten questions across skills', false, run('Quick mix', () => mixed(course, items, 10, has))],
    ]],
    ['Words', [
      ['Match the words', 'Pair each word with its meaning', false, run('Match', () => [0, 1, 2].map(() => ex.match(sample(wp, 12))))],
      ['Word scramble', 'Put syllables back in order', words.filter((w) => canScramble(w, course)).length < 3 && 'Opens with your first words', run('Word scramble', () => sample(words.filter((w) => canScramble(w, course)), 8).map((w) => ex.scramble(w, course)))],
      ['Speed round', 'How many in 60 seconds? The clock stops while you read a correction', fewWords, run('Speed round', () => mixed(course, words, 60, false).filter((x) => x.kind === 'choice'), 60)],
    ]],
    ['Sentences', [
      ['Sentence builder', 'Put the words in order', sentences.filter(canBuild).length < 2 && 'Opens with your first sentences', run('Sentence builder', () => sample(sentences.filter(canBuild), 8).map(ex.build))],
      ['Missing word', 'Complete the sentence', fewSent, run('Missing word', () => sample(sentences, 10).map((x) => ex.missing(x, all)).filter((x) => !!x))],
    ]],
    ['Listening and speaking', [
      ['Listen and identify', 'Hear it, choose what it was', noSound, run('Listen', () => sample(items, 10).map((i) => ex.listen(i, items)))],
      ['Say it aloud', 'Record yourself and compare', false, run('Say it aloud', () => sample([...sentences, ...wp], 6).map(ex.speak))],
    ]],
    ['Writing', [
      ['Trace letters', 'Draw over the outline', false, run('Trace letters', () => sample(items.filter((i) => i.kind === 'letter').length ? items.filter((i) => i.kind === 'letter') : course.units[0].items, 6).map(ex.trace))],
      ['Spelling', has ? 'Hear a word and type it' : 'See the meaning and type the word', fewWords, run('Spelling', () => sample(words, 8).map(has ? ex.spell : ex.type))],
    ]],
  ]
  const scenes = course.units.filter((u, i) => (u.dialogue || u.reading) && unitOpen(l, course.units, i))
  if (scenes.length) groups.push(['Conversations and reading', scenes.flatMap((u): Act[] => [
    ...(u.dialogue ? [[u.dialogue.title, 'Choose what you would say', false, run(u.dialogue.title, () => dialogueSteps(u))] as Act] : []),
    ...(u.reading ? [[u.reading.title, 'Read a short text and answer', false, run(u.reading.title, () => readingSteps(u))] as Act] : []),
  ])])
  return (
    <div className="page">
      <h1>Practice</h1>
      {groups.map(([title, acts]) => (
        <section key={title} className="acts"><h2>{title}</h2><ul>{acts.map(([t, about, blocked, go]) => (
          <li key={t}><button disabled={!!blocked} onClick={go}><b>{t}</b><small>{blocked || about}</small></button></li>
        ))}</ul></section>
      ))}
    </div>
  )
}

export function Dictionary({ course }: PageProps) {
  const l = langState(useStore())
  const [tab, setTab] = useState<'words' | 'letters' | 'grammar' | 'saved'>('words')
  const [q, setQ] = useState('')
  const all = useMemo(() => [...allItems(course.code).values()], [course])
  const query = q.trim()
  const hit = (i: Item) => !query || i.en.toLowerCase().includes(query.toLowerCase()) || normalize(i.s).includes(normalize(query)) || (!!i.spoken && normalize(i.spoken).includes(normalize(query))) || (!!loosen(query) && loosen(i.t).includes(loosen(query)))
  const list = all.filter((i) => (tab === 'saved' ? l.saved.includes(i.id) : tab === 'letters' ? i.kind === 'letter' : i.kind !== 'letter')).filter(hit)
  const units = course.units.filter((u) => u.notes.length)
  const notes = units.map((u) => ({ u, notes: u.notes.filter((n) => !query || `${n.title} ${n.body}`.toLowerCase().includes(query.toLowerCase())) })).filter((x) => x.notes.length)
  return (
    <div className="page">
      <h1>Dictionary</h1>
      <input type="search" className="search" placeholder={`Search in English, ${course.name} or by sound`} aria-label="Search the dictionary" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="tabs" role="group" aria-label="Show">{(['words', 'letters', 'grammar', 'saved'] as const).map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{{ words: 'Words and phrases', letters: 'Letters', grammar: 'Grammar', saved: 'Saved' }[t]}</button>)}</div>
      {tab === 'grammar' ? notes.map(({ u, notes }) => (
        <section key={u.id}><h2>{u.title}</h2>{notes.map((n) => <details key={n.title} className="gram"><summary>{n.title}</summary><p><Rich text={n.body} lang={course.code} /></p></details>)}</section>
      )) : (
        <ul className={tab === 'letters' ? 'letters' : 'entries'}>
          {list.map((i) => (
            <li key={i.id}>
              <div><Script lang={course.code} className="entry-script">{i.s}</Script><span>{i.t}</span></div>
              <div><span>{i.en}</span><ItemNotes item={i} lang={course.code} /></div>
              <div className="entry-act"><Play item={i} lang={course.code} /><Save item={i} /></div>
            </li>
          ))}
        </ul>
      )}
      {(tab === 'grammar' ? !notes.length : !list.length) && <p className="empty">{tab === 'saved' && !query ? 'Tap the star on any word to keep it here.' : `Nothing in this course matches "${query}".`}</p>}
    </div>
  )
}

const SKILL_NAME: Record<Skill, string> = { reading: 'Reading', writing: 'Writing', listening: 'Listening', speaking: 'Speaking', vocabulary: 'Vocabulary', grammar: 'Grammar' }
export function Progress({ course, go }: PageProps) {
  const s = useStore()
  const l = langState(s)
  const acc = (k: Skill) => { const r = l.skills[k]?.recent ?? []; return r.length ? r.reduce((a, b) => a + b, 0) / r.length : undefined }
  const measured = SKILLS.map((k) => [k, acc(k), l.skills[k]?.total ?? 0] as const)
  const solid = measured.filter(([, a, n]) => a !== undefined && n >= 5) as [Skill, number, number][]
  const weak = [...solid].sort((a, b) => a[1] - b[1])[0]
  const all = allItems(course.code)
  const cards = Object.entries(l.cards)
  const strong = cards.filter(([, c]) => c.reps >= 2).length
  const units = course.units
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return { d, n: s.days[dayKey(d)] ?? 0 } })
  const max = Math.max(s.settings.goal, ...days.map((x) => x.n))
  return (
    <div className="page">
      <h1>Your {course.name} progress</h1>
      <section><h2>Course</h2>
        {(['A0', 'A1'] as const).map((lv) => { const us = units.filter((u) => u.level === lv); const n = us.filter((u) => unitDone(l, u)).length; return <div className="skill" key={lv}><b>{lv}</b><Bar value={n / us.length} label={`${lv} units passed`} /><span>{n} of {us.length} units</span></div> })}
        <p>{cards.length} of {all.size} letters, words and sentences met. {strong} remembered across more than one day. {dueIds(l).length} due for revision.</p>
      </section>
      <section><h2>Skills</h2><p className="quiet">Accuracy over your last 30 answers in each skill. Speaking uses your own ratings.</p>
        {measured.map(([k, a]) => <div className="skill" key={k}><b>{SKILL_NAME[k]}</b><Bar value={a ?? 0} label={SKILL_NAME[k]} /><span>{a === undefined ? 'Not measured yet' : `${Math.round(a * 100)}%`}</span></div>)}
        {weak && weak[1] < 0.9 && <p><b>{SKILL_NAME[weak[0]]}</b> needs the most work right now. <button className="link" onClick={() => go('practice')}>Go to practice</button></p>}
      </section>
      <section><h2>Last two weeks</h2>
        <div className="days">{days.map(({ d, n }) => <div key={d.toISOString()} title={`${d.toLocaleDateString()}: ${n} answers`}><i style={{ height: `${(n / max) * 100}%` }} className={n >= s.settings.goal ? 'met' : ''} /><small>{d.getDate()}</small><span className="sr">{n} answers</span></div>)}</div>
      </section>
      {l.tests.length > 0 && <section><h2>Checks and tests</h2><ul className="plain">{[...l.tests].reverse().slice(0, 10).map((t) => <li key={t.at}><b>{units.find((u) => t.id.startsWith(`${u.id}.`))?.title ?? t.id}</b> <span>{Math.round(t.score * 100)}%</span> <span className="quiet">{new Date(t.at).toLocaleDateString()}</span></li>)}</ul></section>}
    </div>
  )
}

function download(name: string, text: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export function Settings({ course, go }: PageProps) {
  const s = useStore()
  const { settings: x } = s
  useAudio()
  const inst = useInstall()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [sure, setSure] = useState(false)
  const voice = voiceFor(course.code)
  const restore = async (f?: File) => {
    if (!f) return
    try { const j = JSON.parse(await f.text()); if (!isState(j)) throw 0; replaceState(j); setMsg('Progress restored.') } catch { setMsg('That file is not a backup from this app. Your progress was not changed.') }
  }
  const hello = course.units.find((u) => u.id === 'greetings')!.words[0]
  return (
    <div className="page settings">
      <h1>Settings</h1>
      <section><h2>Language</h2><div className="tabs" role="group" aria-label="Language">{LANGS.map((k) => <button key={k} aria-pressed={k === course.code} onClick={() => setLang(k)}><Script lang={k}>{COURSES[k].native}</Script> {COURSES[k].name}</button>)}</div>
        <p className="quiet">Each language keeps its own progress. <button className="link" onClick={() => go('placement')}>Take the {course.name} placement test</button></p></section>
      <section><h2>Install the app</h2>
        {inst === 'installed' ? <p>Installed on this device. Lessons work without internet.</p> : inst === 'ready' ? <><p>Install it to open from your desktop or home screen and learn offline.</p><button className="primary" onClick={() => void install()}>Install</button></> : <ul className="how"><li><b>Windows, Mac or Linux:</b> open this page in Chrome or Edge and choose the install icon in the address bar.</li><li><b>Android tablet or phone:</b> open the Chrome menu, then Add to home screen.</li><li><b>iPad or iPhone:</b> open it in Safari, tap Share, then Add to Home Screen.</li></ul>}
      </section>
      <section><h2>Learning</h2>
        <label className="set"><span><b>Show sound spelling</b><small>Latin letters beside the script. Turn it off once you can read.</small></span><input type="checkbox" checked={x.translit} onChange={(e) => setSettings({ translit: e.target.checked })} /></label>
        <label className="set"><span><b>Show streak</b></span><input type="checkbox" checked={x.streak} onChange={(e) => setSettings({ streak: e.target.checked })} /></label>
        <label className="set"><span><b>Daily goal</b></span><select value={x.goal} onChange={(e) => setSettings({ goal: Number(e.target.value) })}>{[10, 20, 40, 60].map((n) => <option key={n} value={n}>{n} answers</option>)}</select></label>
      </section>
      <section><h2>Sound</h2>
        <p>{voice ? <>Using the voice <b>{voice.name}</b> from this device. It is computer speech, not a native speaker. <button className="link" onClick={() => play(hello, course.code)}>Test it</button></> : `No ${course.name} voice was found on this device.`}</p><SoundNotice course={course} />
        <label className="set"><span><b>Speaking speed</b></span><input type="range" min="0.5" max="1.1" step="0.05" value={x.rate} onChange={(e) => setSettings({ rate: Number(e.target.value) })} aria-valuetext={`${Math.round(x.rate * 100)}%`} /></label>
      </section>
      <section><h2>Display</h2>
        <label className="set"><span><b>Text size</b></span><input type="range" min="0.9" max="1.4" step="0.1" value={x.textSize} onChange={(e) => setSettings({ textSize: Number(e.target.value) })} aria-valuetext={`${Math.round(x.textSize * 100)}%`} /></label>
        <label className="set"><span><b>Theme</b></span><select value={x.theme} onChange={(e) => setSettings({ theme: e.target.value as typeof x.theme })}><option value="system">Match device</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
      </section>
      <section><h2>Your data</h2>
        <p>Progress is kept only on this device. There is no account, and nothing is uploaded. Save a backup to move to another device.</p>
        {didSaveFail() && <p className="notice">This browser is blocking storage, so progress will be lost when you close the page. Save a backup first.</p>}
        <div className="row start"><button onClick={() => download(`language-progress-${dayKey()}.json`, JSON.stringify(get()), 'application/json')}>Save backup</button><button onClick={() => file.current?.click()}>Restore backup</button>
          {sure ? <button className="danger" onClick={() => { set(() => blank()); go('home') }}>Erase everything</button> : <button onClick={() => setSure(true)}>Erase progress</button>}</div>
        <input ref={file} type="file" accept="application/json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = '' }} />
        <p role="status">{msg}</p>
      </section>
      <section><h2>About the lessons</h2>
        <p>{course.reviewed ? `The ${course.name} lessons have been checked by a proficient speaker.` : `The ${course.name} lessons are drafts. A native speaker has not checked them yet, so treat unusual wording with care and report anything that looks wrong.`}</p>
        {s.flags.length > 0 && <button onClick={() => download('reported-mistakes.csv', '\ufeff' + ['language,text,meaning,reported', ...s.flags.map((f) => [f.lang, f.text, f.meaning, new Date(f.at).toISOString()].map((v) => `"${v.replace(/"/g, '""')}"`).join(','))].join('\n'), 'text/csv')}>Save {s.flags.length} reported {s.flags.length === 1 ? 'mistake' : 'mistakes'}</button>}
      </section>
    </div>
  )
}

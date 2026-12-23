import { useCallback, useEffect, useState } from 'react'
import { COURSES } from './content'
import { loadRecordings } from './engine/audio'
import { useStore } from './engine/store'
import { Icon, Script } from './ui/common'
import { Dictionary, Home, Learn, Practice, Progress, Settings } from './ui/pages'
import { Player, type Session } from './ui/Player'
import { Placement, Welcome } from './ui/Welcome'

const PAGES = { home: Home, learn: Learn, practice: Practice, dictionary: Dictionary, progress: Progress, settings: Settings }
type Page = keyof typeof PAGES
const NAV: [Page, string][] = [['home', 'Home'], ['learn', 'Learn'], ['practice', 'Practice'], ['dictionary', 'Dictionary'], ['progress', 'Progress']]
const here = () => window.location.hash.replace(/^#\//, '') || 'home'

export function App() {
  const s = useStore()
  const [path, setPath] = useState(here)
  const [active, setActive] = useState<{ make: () => Session; session: Session; key: number }>()
  const [welcome, setWelcome] = useState(!s.lang)

  useEffect(() => {
    const f = () => { setPath(here()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { if (s.lang) loadRecordings(s.lang) }, [s.lang])
  useEffect(() => {
    const root = document.documentElement
    root.style.fontSize = `${s.settings.textSize * 100}%`
    if (s.settings.theme === 'system') delete root.dataset.theme
    else root.dataset.theme = s.settings.theme
    root.dataset.lang = s.lang ?? ''
  }, [s.settings, s.lang])

  const go = useCallback((p: string) => { window.location.hash = `/${p}` }, [])
  const start = useCallback((make: () => Session) => {
    void navigator.storage?.persist?.()
    setActive({ make, session: make(), key: Date.now() })
    go('session')
  }, [go])

  if (welcome || !s.lang) return <Welcome onReady={() => { setWelcome(false); go('home') }} />
  const course = COURSES[s.lang]
  if (path === 'placement') return <Placement lang={s.lang} onDone={() => go('home')} />
  if (path === 'session' && active) return <Player key={active.key} session={active.session} lang={s.lang} onClose={() => window.history.back()} onAgain={() => setActive({ ...active, session: active.make(), key: Date.now() })} />
  const page: Page = path in PAGES ? (path as Page) : 'home'
  const View = PAGES[page]
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <nav aria-label="Main">
        <a className="lang" href="#/settings" aria-label={`Learning ${course.name}. Open settings`}><Script lang={s.lang}>{course.native}</Script></a>
        {NAV.map(([p, label]) => <a key={p} href={`#/${p}`} aria-current={page === p ? 'page' : undefined}><Icon name={p} /><span>{label}</span></a>)}
        <a className="cog" href="#/settings" aria-current={page === 'settings' ? 'page' : undefined}><Icon name="settings" /><span>Settings</span></a>
      </nav>
      <main id="main" tabIndex={-1}><View key={s.lang} course={course} start={start} go={go} /></main>
    </div>
  )
}

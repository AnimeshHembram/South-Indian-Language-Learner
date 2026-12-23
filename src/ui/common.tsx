import type { ReactNode } from 'react'
import { canPlay, play, useAudio } from '../engine/audio'
import { langState, toggleSaved, useStore } from '../engine/store'
import type { Item, LangCode } from '../engine/types'

const PATHS: Record<string, string> = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  learn: 'M6 3v18M6 6h12l-3 3 3 3H6',
  practice: 'M4 7h10v13H4zM9 4h11v13',
  dictionary: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 17a2 2 0 0 1 2-2h12M9 8h6',
  progress: 'M5 20v-7M12 20V4M19 20v-11',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  sound: 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  star: 'M12 4l2.4 5.2 5.6.7-4.1 3.9 1 5.6L12 16.6l-4.9 2.8 1-5.6L4 9.9l5.6-.7z',
  mic: 'M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
  back: 'M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4',
  down: 'M6 9l6 6 6-6',
}
export function Icon({ name, fill }: { name: keyof typeof PATHS & string; fill?: boolean }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>
}

/** Target-language text. The lang attribute gives screen readers the right voice. */
export function Script({ children, lang, className }: { children: ReactNode; lang: LangCode; className?: string }) {
  return <span lang={lang} className={`script ${className ?? ''}`}>{children}</span>
}
export function Play({ item, lang, slow, big }: { item: Item; lang: LangCode; slow?: boolean; big?: boolean }) {
  useAudio()
  if (!canPlay(lang, item)) return null
  return (
    <button type="button" className={big ? 'round big' : 'round'} onClick={(e) => { e.stopPropagation(); play(item, lang, slow) }} aria-label={slow ? 'Play slowly' : 'Play'}>
      {slow ? <span className="slow">½</span> : <Icon name="sound" />}
    </button>
  )
}
export function Save({ item }: { item: Item }) {
  const on = langState(useStore()).saved.includes(item.id)
  return <button type="button" className="round" aria-pressed={on} aria-label={on ? 'Remove from saved' : 'Save'} onClick={(e) => { e.stopPropagation(); toggleSaved(item.id) }}><Icon name="star" fill={on} /></button>
}
/** The station board: the word in its script, how it sounds, what it means. */
export function Board({ s, t, en, lang, small, children }: { s: string; t?: string; en?: string; lang: LangCode; small?: boolean; children?: ReactNode }) {
  const n = [...s].length
  const long = n > 14
  return (
    <div className={`board ${small ? 'small' : ''} ${long ? 'long' : n < 4 ? 'letter' : ''}`}>
      <Script lang={lang} className="board-script">{s}</Script>
      {t && <span className="board-line">{t}</span>}
      {en && <span className="board-line">{en}</span>}
      {children}
    </div>
  )
}
/** Note text may mix English with target script; tag the script runs. */
export function Rich({ text, lang }: { text: string; lang: LangCode }) {
  return <>{text.split(/([\u0b80-\u0bff\u0c00-\u0d7f\u200c\u200d]+(?:\s+[\u0b80-\u0bff\u0c00-\u0d7f\u200c\u200d]+)*)/).map((p, i) => (i % 2 ? <Script key={i} lang={lang}>{p}</Script> : p))}</>
}
export function Bar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100)
  return <div className="bar" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
}
export function ItemNotes({ item, lang }: { item: Item; lang: LangCode }) {
  if (!item.spoken && !item.note) return null
  return (
    <div className="item-notes">
      {item.spoken && <p><b>In conversation:</b> <Script lang={lang}>{item.spoken}</Script></p>}
      {item.note && <p><Rich text={item.note} lang={lang} /></p>}
    </div>
  )
}

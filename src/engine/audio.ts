import { useSyncExternalStore } from 'react'
import { COURSES } from '../content'
import type { Item, LangCode } from './types'
import { get } from './store'

/**
 * Sound comes from two places, in this order:
 *  1. a recording listed in public/audio/<lang>/index.json  { "script text": "file.mp3" }
 *  2. a text-to-speech voice for that language on the device.
 * If neither exists the app says so. It never reads one language with another language's voice.
 */
let voices: SpeechSynthesisVoice[] = []
const recordings: Partial<Record<LangCode, Record<string, string>>> = {}
const subs = new Set<() => void>()
let version = 0
const ping = () => { version++; subs.forEach((f) => f()) }

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : undefined
if (synth) {
  const refresh = () => { voices = synth.getVoices(); ping() }
  refresh()
  synth.addEventListener?.('voiceschanged', refresh)
}
export function loadRecordings(lang: LangCode) {
  if (recordings[lang]) return
  recordings[lang] = {}
  fetch(`${import.meta.env.BASE_URL}audio/${lang}/index.json`).then((r) => (r.ok ? r.json() : {})).then((j) => { recordings[lang] = j; ping() }).catch(() => {})
}
export function voiceFor(lang: LangCode): SpeechSynthesisVoice | undefined {
  const match = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(lang))
  return match.find((v) => /natural|google|neural/i.test(v.name)) ?? match[0]
}
export function canPlay(lang: LangCode, item?: Item): boolean {
  if (voiceFor(lang)) return true
  return !!item && !!recordings[lang]?.[item.s]
}
export function useAudio(): number { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => version) }

let player: HTMLAudioElement | undefined
export function stop() { player?.pause(); synth?.cancel() }
export function play(item: Pick<Item, 's'>, lang: LangCode, slow = false): boolean {
  stop()
  const rate = get().settings.rate * (slow ? 0.65 : 1)
  const file = recordings[lang]?.[item.s]
  if (file) {
    player = new Audio(`${import.meta.env.BASE_URL}audio/${lang}/${file}`)
    player.playbackRate = rate
    void player.play().catch(() => {})
    return true
  }
  const voice = voiceFor(lang)
  if (!voice || !synth) return false
  const u = new SpeechSynthesisUtterance(item.s.replace(/_+/g, ''))
  u.voice = voice
  u.lang = COURSES[lang].bcp47
  u.rate = rate
  synth.speak(u)
  return true
}

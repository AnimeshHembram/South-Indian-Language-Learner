import { cleanScript, hasScript } from './script'
import type { Item } from './types'

export type Verdict = 'correct' | 'translit' | 'close' | 'wrong'

export function normalize(text: string): string {
  return cleanScript(text).replace(/[.,?!'"\u2019]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
}
/** Forgiving comparison for romanized answers: "nandri", "nanri" style differences in length marks are ignored. */
export function loosen(text: string): string {
  return normalize(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/w/g, 'v')
    .replace(/(t|d|k|g|p|b)h/g, '$1').replace(/(.)\1+/g, '$1')
}
export function distance(a: string, b: string): number {
  const x = [...a], y = [...b]
  let row = y.map((_, i) => i + 1)
  row.unshift(0)
  for (let i = 1; i <= x.length; i++) {
    const next = [i]
    for (let j = 1; j <= y.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1))
    row = next
  }
  return row[y.length]
}
export function checkTyped(answer: string, item: Item): Verdict {
  const got = normalize(answer)
  if (!got) return 'wrong'
  if (!hasScript(got)) return loosen(got) === loosen(item.t) ? 'translit' : 'wrong'
  const accepted = [item.s, item.spoken, ...(item.alts ?? [])].filter((x): x is string => !!x).map(normalize)
  if (accepted.includes(got)) return 'correct'
  return normalize(item.s).length > 3 && distance(got, normalize(item.s)) === 1 ? 'close' : 'wrong'
}
export function tokens(sentence: string): string[] { return normalize(sentence).split(' ') }
export function checkOrder(tiles: string[], item: Item): boolean {
  const got = tiles.join(' ')
  return [item.s, ...(item.alts ?? [])].some((a) => normalize(a) === got)
}

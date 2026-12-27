import { site } from '../config/site'

type Style = { locale: string; hour12: boolean }

/** "18:30" as this guesthouse writes it: 18:30 or 6:30 pm. */
export function clock(time: string, { locale, hour12 }: Style = site) {
  const [h, m] = time.split(':').map(Number)
  if (!hour12) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(Date.UTC(2000, 0, 1, h, m)).toLowerCase()
}

export const money = (amount: number, { locale, currency }: { locale: string; currency: string } = site) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)

/** Distances are kept in miles and shown in the guesthouse's own unit. */
export function distance(miles: number, unit: 'miles' | 'km' = site.distance) {
  if (miles === 0) return 'On site'
  const n = unit === 'km' ? miles * 1.609 : miles
  const text = n < 10 ? String(Math.round(n * 10) / 10) : String(Math.round(n))
  return `${text} ${unit === 'km' ? 'km' : text === '1' ? 'mile' : 'miles'}`
}

/** A yyyy-mm-dd date with the month as a word, because 09/01 means different days in different countries. */
export const day = (iso: string, locale: string = site.locale) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00Z`))

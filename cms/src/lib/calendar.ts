// Date helpers for the campaign calendar (components/admin/CampaignCalendar.tsx), in Swedish time.
export const ZONE = 'Europe/Stockholm'
export const DAYS = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön']

/** "2026-12-16" for an instant, as the day it is in Sweden. */
export const dayKey = (date: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
export const time = (date: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(date)

/** The month to show: from ?manad, else this month in Sweden. */
export function monthOf(param: unknown, now = new Date()): { year: number; month: number } {
  const match = typeof param === 'string' ? /^(\d{4})-(\d{2})$/.exec(param) : null
  if (match && Number(match[2]) >= 1 && Number(match[2]) <= 12) return { year: Number(match[1]), month: Number(match[2]) }
  const [year, month] = dayKey(now).split('-').map(Number)
  return { year, month }
}

export const pad = (n: number) => String(n).padStart(2, '0')
export const shift = ({ year, month }: { year: number; month: number }, by: number) => {
  const index = year * 12 + (month - 1) + by
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`
}

/** The calendar's days: whole weeks from the Monday on or before the 1st to the Sunday on or after the last. */
export function weeksOf(year: number, month: number): string[][] {
  const first = new Date(Date.UTC(year, month - 1, 1))
  const start = new Date(first)
  start.setUTCDate(1 - ((first.getUTCDay() + 6) % 7))
  const last = new Date(Date.UTC(year, month, 0))
  const weeks: string[][] = []
  for (const day = new Date(start); day <= last || weeks.at(-1)?.length !== 7; day.setUTCDate(day.getUTCDate() + 1)) {
    if (!weeks.length || weeks.at(-1)!.length === 7) weeks.push([])
    weeks.at(-1)!.push(day.toISOString().slice(0, 10))
  }
  return weeks
}


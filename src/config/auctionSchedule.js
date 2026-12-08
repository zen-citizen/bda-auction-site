/**
 * Single source for auction timeline: dates and which site serial numbers each round
 * covers (must match `biddingSession` in site data).
 *
 * Mapping: `biddingSession === n` on a site → `rounds[n - 1]` here (Round 1 → index 0).
 * `start` / `end` are ISO timestamps (IST) used to mark rounds live / next / closed on the
 * home page, and to build the short date range used in map filters and site details
 * (`getRoundShortRange`); keep them consistent with the display strings.
 * A round that starts and ends on the same day is shown with its date once.
 * Update this file for each new auction; keep `rounds.length` in sync with
 * `biddingSession` values in `sites.json`.
 */
export const auctionSchedule = {
  commencement: '12 March 2026',
  lastDayExpressInterest: '23 March 2026, 17:00 PM',
  rounds: [
    {
      start: '2026-03-24T11:00:00+05:30',
      end: '2026-03-25T17:00:00+05:30',
      startDisplay: '24 March 2026, 11:00 AM',
      endDisplay: '25 March 2026, 17:00 PM',
      sitesRange: '1 - 42',
    },
    {
      start: '2026-03-25T11:00:00+05:30',
      end: '2026-03-26T17:00:00+05:30',
      startDisplay: '25 March 2026, 11:00 AM',
      endDisplay: '26 March 2026, 17:00 PM',
      sitesRange: '43 - 83',
    },
    {
      start: '2026-03-26T11:00:00+05:30',
      end: '2026-03-27T17:00:00+05:30',
      startDisplay: '26 March 2026, 11:00 AM',
      endDisplay: '27 March 2026, 17:00 PM',
      sitesRange: '84 - 125',
    }
  ],
}

/**
 * @param {number|string|null|undefined} session - 1-based `biddingSession` from site data
 * @returns {{ start: string, end: string, startDisplay: string, endDisplay: string, sitesRange: string } | null}
 */
export function getRoundBySession(session) {
  if (session == null || session === '') return null
  const n = typeof session === 'string' ? parseInt(session, 10) : Number(session)
  if (!Number.isFinite(n) || n < 1) return null
  return auctionSchedule.rounds[n - 1] ?? null
}

/**
 * @param {{ start?: string, end?: string }} round
 * @param {number} [now] epoch ms
 * @returns {'live' | 'upcoming' | 'closed' | null} null when the round has no timestamps
 */
export function getRoundStatus(round, now = Date.now()) {
  const start = Date.parse(round?.start)
  const end = Date.parse(round?.end)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null
  if (now < start) return 'upcoming'
  if (now <= end) return 'live'
  return 'closed'
}

// "24 March 2026, 11:00 AM" -> { date: "24 March 2026", time: "11:00 AM" }
function splitDisplay(value) {
  const str = String(value ?? '').trim()
  const i = str.lastIndexOf(',')
  return i === -1 ? { date: str, time: '' } : { date: str.slice(0, i).trim(), time: str.slice(i + 1).trim() }
}

const stripYear = (date) => date.replace(/\s\d{4}$/, '')

/**
 * Full bidding window for display, without the year.
 * Same day:      "18 November, 11:00 AM – 17:00 PM"
 * Different days: "24 March, 11:00 AM – 25 March, 17:00 PM"
 * @param {{ startDisplay: string, endDisplay: string }} round
 */
export function formatRoundDates(round) {
  const s = splitDisplay(round?.startDisplay)
  const e = splitDisplay(round?.endDisplay)
  const join = (p) => [stripYear(p.date), p.time].filter(Boolean).join(', ')
  if (s.date && s.date === e.date) {
    const times = [s.time, e.time].filter(Boolean).join(' – ')
    return times ? `${stripYear(s.date)}, ${times}` : stripYear(s.date)
  }
  return `${join(s)} – ${join(e)}`
}

const IST = 'Asia/Kolkata'
const part = (ms, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: IST, ...opts }).format(ms)

/**
 * Short date range for lists and filters, built from `start` / `end`.
 * Same day: "18 Nov 2026"; same month: "24-25 Mar 2026";
 * different months: "30 Mar - 1 Apr 2026"; different years: "30 Dec 2026 - 1 Jan 2027".
 * @param {{ start?: string, end?: string }} round
 * @returns {string} empty when the round has no valid timestamps
 */
export function getRoundShortRange(round) {
  const start = Date.parse(round?.start)
  const end = Date.parse(round?.end)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return ''
  const d = (ms) => part(ms, { day: 'numeric' })
  const m = (ms) => part(ms, { month: 'short' })
  const y = (ms) => part(ms, { year: 'numeric' })
  if (y(start) !== y(end)) return `${d(start)} ${m(start)} ${y(start)} - ${d(end)} ${m(end)} ${y(end)}`
  if (m(start) !== m(end)) return `${d(start)} ${m(start)} - ${d(end)} ${m(end)} ${y(end)}`
  if (d(start) !== d(end)) return `${d(start)}-${d(end)} ${m(end)} ${y(end)}`
  return `${d(end)} ${m(end)} ${y(end)}`
}

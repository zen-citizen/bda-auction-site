/**
 * Every eAuction shown on the site. BDA sometimes runs two or more at once, so each
 * auction carries its own dates, rounds, sites and map boundaries.
 *
 * Per auction:
 * - `id`: folder name, used in URLs (`/map?auction=<id>`). Sites come from
 *   `auctions/<id>/sites.csv`, boundaries from `public/auctions/<id>/boundaries.kmz`.
 * - `number` / `publicationDate`: as printed on the BDA notification.
 * - `commencementAt` / `lastDayExpressInterestAt`: ISO timestamps (IST) that drive the
 *   auction's status on the home page; the matching `*Display` strings are what is shown.
 * - `rounds[]`: `start` / `end` ISO timestamps (IST) mark rounds live / upcoming / closed;
 *   `startDisplay` / `endDisplay` are shown; `sitesRange` ("start - end", by `Sl_No`) assigns
 *   each site its `biddingSession` when `npm run generate-sites` runs (Round 1 → session 1).
 *   A round that starts and ends on the same day is shown with its date once.
 *
 * Remove an auction from this list once it has closed and moved to the Archive page.
 */
export const auctions = [
  {
    id: 'T-16-2025-26',
    number: 'T-16/2025-26',
    publicationDate: '3/1/2026',
    commencementAt: '2026-03-12T00:00:00+05:30',
    commencementDisplay: '12 March 2026',
    lastDayExpressInterestAt: '2026-03-23T17:00:00+05:30',
    lastDayExpressInterestDisplay: '23 March 2026, 17:00 PM',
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
      },
    ],
  },
]

/** BDA rules the eAuctions are conducted under (linked from each auction card). */
export const DISPOSAL_RULES_URL =
  'https://www.bdakarnataka.in/api/media/about-us/pdf_press_release/Conducted_under_BDA_Disposal_of_Corner__Intermediate___Other_Auctionable_Sites_Rules__1984_1769170438464_fbcab00b.pdf'

const IST = 'Asia/Kolkata'
const part = (ms, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: IST, ...opts }).format(ms)

export const boundariesUrl = (auction) => `/auctions/${auction.id}/boundaries.kmz`

/** @returns {object|null} the auction with this id */
export function getAuction(id) {
  return auctions.find((a) => a.id === id) ?? null
}

/**
 * @param {object} auction
 * @param {number|string|null|undefined} session - 1-based `biddingSession` from site data
 */
export function getRoundBySession(auction, session) {
  if (!auction || session == null || session === '') return null
  const n = typeof session === 'string' ? parseInt(session, 10) : Number(session)
  if (!Number.isFinite(n) || n < 1) return null
  return auction.rounds[n - 1] ?? null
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

/**
 * Where an auction is in its life:
 * - `announced`: published, interest not yet open (before commencement)
 * - `interestOpen`: between commencement and the last day to express interest
 * - `biddingLive`: a bidding round is running now
 * - `biddingSoon`: interest closed, next round not started yet
 * - `closed`: every round has ended
 * @returns {'announced' | 'interestOpen' | 'biddingLive' | 'biddingSoon' | 'closed'}
 */
export function getAuctionStatus(auction, now = Date.now()) {
  const statuses = auction.rounds.map((r) => getRoundStatus(r, now))
  if (statuses.includes('live')) return 'biddingLive'
  if (statuses.length && statuses.every((s) => s === 'closed')) return 'closed'
  const commencement = Date.parse(auction.commencementAt)
  const lastDay = Date.parse(auction.lastDayExpressInterestAt)
  if (Number.isFinite(commencement) && now < commencement) return 'announced'
  if (Number.isFinite(lastDay) && now <= lastDay) return 'interestOpen'
  return 'biddingSoon'
}

/**
 * The date that matters next for an auction, by status:
 * announced → interest opens; interestOpen → last day to express interest;
 * biddingSoon → next round starts; biddingLive → live round closes; closed → last round ended.
 * @returns {{ status: string, at: number }} `at` is epoch ms (NaN if the date is missing)
 */
export function getNextKeyDate(auction, now = Date.now()) {
  const status = getAuctionStatus(auction, now)
  const rounds = auction.rounds
  let at
  if (status === 'announced') at = Date.parse(auction.commencementAt)
  else if (status === 'interestOpen') at = Date.parse(auction.lastDayExpressInterestAt)
  else if (status === 'biddingLive') at = Date.parse(rounds.find((r) => getRoundStatus(r, now) === 'live')?.end)
  else if (status === 'biddingSoon') at = Date.parse(rounds.find((r) => getRoundStatus(r, now) === 'upcoming')?.start)
  else at = Date.parse(rounds[rounds.length - 1]?.end)
  return { status, at }
}

/**
 * Compact IST date for tight spaces: "16 Dec, 17:00", or "5 Jan" when the time is midnight.
 * @param {number} ms epoch ms
 */
export function formatShortDateTime(ms) {
  if (!Number.isFinite(ms)) return ''
  const date = part(ms, { day: 'numeric', month: 'short' })
  const time = part(ms, { hour: '2-digit', minute: '2-digit', hour12: false })
  return time === '00:00' ? date : `${date}, ${time}`
}

const STATUS_ORDER = { biddingLive: 0, interestOpen: 1, biddingSoon: 2, announced: 3, closed: 4 }
const firstRoundStart = (a) => Date.parse(a.rounds[0]?.start) || 0

/**
 * Auctions in the order people should see them: running ones first, then by date.
 * Closed auctions come last, newest first.
 */
export function sortAuctions(list, now = Date.now()) {
  return [...list].sort((a, b) => {
    const sa = STATUS_ORDER[getAuctionStatus(a, now)]
    const sb = STATUS_ORDER[getAuctionStatus(b, now)]
    if (sa !== sb) return sa - sb
    return sa === STATUS_ORDER.closed
      ? firstRoundStart(b) - firstRoundStart(a)
      : firstRoundStart(a) - firstRoundStart(b)
  })
}

/**
 * Auctions to feature on the home page: every one that has not closed. When all have
 * closed, the most recent one, so the page is never empty.
 */
export function getCurrentAuctions(now = Date.now()) {
  const sorted = sortAuctions(auctions, now)
  const open = sorted.filter((a) => getAuctionStatus(a, now) !== 'closed')
  return open.length ? open : sorted.slice(0, 1)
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

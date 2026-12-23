/** Sample data for the demo. Dates for T-18 and T-19 are made up; the sites reuse T-16/2025-26. */
import { getSitesData } from '../../lib/sitesData'
import { splitRounds } from './rules'

const LAYOUT_NAMES = {
  'BANASHANKARI 6TH STAGE': 'Banashankari 6th Stage',
  'BANASHNKARI 6TH STAGE': 'Banashankari 6th Stage',
  'Banashankari 6th stage': 'Banashankari 6th Stage',
  'F.E.Matadahalli': 'F.E. Matadahalli',
  'FE Anjanapura': 'F.E. Anjanapura',
  'JP NAGAR 8th Phase': 'JP Nagar 8th Phase',
  'JP NAGAR 9TH Phase 7th Block': 'JP Nagar 9th Phase',
  'KUMARASWAMY 2 ND STAGE': 'Kumaraswamy 2nd Stage',
  'Kengeri Sattellite': 'Kengeri Satellite',
  'Sir M V  Layout': 'Sir M V Layout',
}

const SITES = getSitesData('T-16-2025-26').sites.map((s) => ({
  slNo: s.slNo, siteNo: s.siteNo, layout: LAYOUT_NAMES[s.layout] ?? s.layout, layoutDetails: s.layoutDetails,
  zone: s.zone, type: s.type, siteSize: s.siteSize, eToW: s.eToW, nToS: s.nToS, totalArea: s.totalArea,
  ratePerSqMtr: s.ratePerSqMtr, lat: s.lat, lng: s.lng, surveyNo: s.surveyNo,
  contactNumber: '', // no real phone numbers in the demo
}))

const sitesFor = (count) => SITES.slice(0, count).map((s) => ({ ...s }))

export const PEOPLE = [
  { id: 'editor', name: 'Sample Editor', designation: 'EM Section', email: 'editor@example.com', role: 'editor', active: true },
  { id: 'vendor', name: 'Sample Vendor', designation: 'Website vendor', email: 'vendor@example.com', role: 'editor', active: true },
  { id: 'approver', name: 'Sample Approver', designation: 'EM Section', email: 'approver@example.com', role: 'approver', active: true },
  { id: 'admin', name: 'Sample Administrator', designation: 'IT Section', email: 'admin@example.com', role: 'admin', active: true },
]

export const emptyData = () => ({
  num: '', fy: '2026-27', publicationDate: '', commencementDate: '', interestDate: '', interestTime: '17:00',
  rounds: [], sites: [], sitesFile: '', boundaries: null, documents: [],
})

const DAY = 86400000
const istDate = (ms) => new Date(ms + 5.5 * 3600000).toISOString().slice(0, 10)

/** Built around today's date so the demo always has a running auction. */
export function seed(now = Date.now()) {
  const day = (n) => istDate(now + n * DAY)
  const at = (n) => new Date(now + n * DAY).toISOString()
  const doc = (id, type, name) => ({ id, type, name, size: 480000 })
  const rounds = (total, starts) =>
    splitRounds([], starts.length, total).map((r, i) => ({ ...r, startDate: day(starts[i]), endDate: day(starts[i]) }))

  const closed = {
    ...emptyData(), num: 16, fy: '2025-26', publicationDate: '2026-01-03', commencementDate: '2026-01-27',
    interestDate: '2026-02-13', sites: SITES, sitesFile: 'T-16 site list.xlsx', boundaries: { name: 'boundaries.kmz' },
    rounds: [
      { last: 42, startDate: '2026-02-16', startTime: '11:00', endDate: '2026-02-17', endTime: '17:00' },
      { last: 83, startDate: '2026-02-17', startTime: '11:00', endDate: '2026-02-18', endTime: '17:00' },
    ],
    documents: [doc('d1', 'notification', 'T-16 notification.pdf')],
  }
  const running = {
    ...emptyData(), num: 18, publicationDate: day(-9), commencementDate: day(-5), interestDate: day(8),
    sites: sitesFor(50), sitesFile: 'T-18 site list.xlsx', rounds: rounds(50, [12, 13]),
    documents: [doc('d2', 'notification', 'T-18 notification.pdf'), doc('d3', 'newspaper', 'T-18 newspaper ad.pdf')],
  }
  const waiting = {
    ...emptyData(), num: 19, publicationDate: day(3), commencementDate: day(7), interestDate: day(21),
    sites: sitesFor(30), sitesFile: 'T-19 site list.xlsx', rounds: rounds(30, [25]),
    documents: [doc('d4', 'notification', 'T-19 notification.pdf')],
  }
  const live = (data, submittedAt, approvedAt) => ({
    v: 1, state: 'live', data, reason: '', submittedBy: 'editor', submittedAt, approvedBy: 'approver', approvedAt,
  })
  const T16 = ['2026-01-02T11:20:00+05:30', '2026-01-03T10:05:00+05:30']
  const log = (id, when, who, action, auctionId, v, number, extra) => ({ id, at: when, who, action, auctionId, v, number, changes: [], ...extra })

  return {
    people: PEOPLE,
    auctions: [
      { id: 'a16', kind: 'full', versions: [live(closed, ...T16)] },
      { id: 'a18', kind: 'full', versions: [live(running, at(-9.2), at(-9))] },
      { id: 'a19', kind: 'full', versions: [{ v: 1, state: 'ready', data: waiting, reason: '' }] },
    ],
    log: [
      log('l4', at(-9), 'approver', 'Approved and published', 'a18', 1, 'T-18/2026-27'),
      log('l3', at(-9.2), 'editor', 'Submitted for approval', 'a18', 1, 'T-18/2026-27'),
      log('l2', T16[1], 'approver', 'Approved and published', 'a16', 1, 'T-16/2025-26'),
      log('l1', T16[0], 'editor', 'Submitted for approval', 'a16', 1, 'T-16/2025-26'),
    ],
  }
}

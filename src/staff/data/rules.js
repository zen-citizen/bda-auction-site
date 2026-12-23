/**
 * The portal's rules: closed lists, date wording, checks and comparisons.
 * No React and no storage here, so the backend can reuse the same rules.
 */
export const NUMBER_PREFIX = 'BDA/EM/e-Auction/T-'
export const FINANCIAL_YEARS = ['2025-26', '2026-27', '2027-28']
export const MAX_ROUNDS = 10
export const MAX_PDF_MB = 20

export const DOC_TYPES = {
  notification: 'Notification',
  geotag: 'Site locations',
  corrigendum: 'Corrigendum',
  newspaper: 'Newspaper ad',
  other: 'Other document',
}

export const CORRIGENDUM_REASONS = [
  'Site dimensions or area corrected',
  'Dates or bidding hours changed',
  'Rate corrected',
  'Site added or withdrawn',
  'Location corrected',
  'Other correction',
]

export const ROLES = {
  editor: { label: 'Editor', can: 'Create and edit drafts, upload files, submit for approval' },
  approver: { label: 'Approver', can: 'Edit, and approve changes submitted by someone else' },
  admin: { label: 'Administrator', can: 'Manage people and put back an earlier version' },
  viewer: { label: 'Viewer', can: 'See drafts and history' },
}

export const STATES = {
  draft: 'Draft',
  ready: 'Ready',
  submitted: 'Awaiting approval',
  sentBack: 'Sent back',
  live: 'Live',
  replaced: 'Replaced',
}

// Sample master list. Until BDA supplies the official one, a layout not in it is only a warning.
export const LAYOUTS = [
  'Arkavathi Layout',
  'Banashankari 6th Stage',
  'F.E. Anjanapura',
  'F.E. Matadahalli',
  'Gnanabharathi Valagerahalli',
  'JP Nagar 8th Phase',
  'JP Nagar 9th Phase',
  'Kengeri Satellite',
  'Kumaraswamy 2nd Stage',
  'RMV 2nd Stage',
  'Sir M V Layout',
]
// Zones are checked only once BDA has supplied the list.
export const ZONES = []

/** Excel columns in template order. `key` is the field name in the site data. */
export const SITE_COLUMNS = [
  { key: 'slNo', label: 'Serial number', required: true },
  { key: 'siteNo', label: 'Site number', required: true },
  { key: 'layout', label: 'Layout', required: true },
  { key: 'layoutDetails', label: 'Layout details' },
  { key: 'zone', label: 'Zone' },
  { key: 'type', label: 'Type', required: true },
  { key: 'siteSize', label: 'Site shape', required: true },
  { key: 'eToW', label: 'East–West' },
  { key: 'nToS', label: 'North–South' },
  { key: 'totalArea', label: 'Total area (sq.m)', required: true },
  { key: 'ratePerSqMtr', label: 'Rate per sq.m', required: true },
  { key: 'lat', label: 'Latitude' },
  { key: 'lng', label: 'Longitude' },
  { key: 'surveyNo', label: 'Survey number' },
  { key: 'contactNumber', label: 'Contact number' },
]

/* ---------- Dates ---------- */

// 8:00 AM to 8:00 PM in 30-minute steps; values are 24-hour "HH:MM"
export const TIMES = Array.from({ length: 25 }, (_, i) => {
  const mins = 8 * 60 + i * 30
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
})

export function timeText(t) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

export function dateText(d) {
  if (!d) return ''
  return new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
}

export const iso = (d, t = '00:00') => (d && t ? `${d}T${t}:00+05:30` : '')

export function dateTimeText(isoValue) {
  const d = new Date(isoValue)
  const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })
  return `${date}, ${timeText(time)}`
}

export function roundText(r) {
  if (!r.startDate || !r.endDate) return 'Dates not set'
  const start = `${dateText(r.startDate)}, ${timeText(r.startTime)}`
  return r.startDate === r.endDate
    ? `${start} – ${timeText(r.endTime)}`
    : `${start} – ${dateText(r.endDate)}, ${timeText(r.endTime)}`
}

/* ---------- Auction helpers ---------- */

export const auctionNumber = (d) => (d.num && d.fy ? `${NUMBER_PREFIX}${d.num}/${d.fy}` : '')
export const shortNumber = (d) => (d.num && d.fy ? `T-${d.num}/${d.fy}` : 'New auction')

/** First and last site of each round. Rounds follow on, so no site is missed or repeated. */
export function roundRanges(rounds, total) {
  let next = 1
  return rounds.map((r, i) => {
    const first = next
    const last = i === rounds.length - 1 ? total : Number(r.last) || 0
    next = last + 1
    return { first, last }
  })
}

/** Set how many rounds there are and share the sites out evenly; dates already chosen are kept. */
export function splitRounds(rounds, count, total) {
  return Array.from({ length: count }, (_, i) => ({
    startDate: '', startTime: '10:00', endDate: '', endTime: '16:00',
    ...rounds[i],
    last: Math.round((total * (i + 1)) / count),
  }))
}

/** The auction in the shape the public site's components already read. */
export function toPublicAuction(d) {
  const ranges = roundRanges(d.rounds, d.sites.length)
  return {
    id: `T-${d.num}-${d.fy}`,
    number: shortNumber(d),
    publicationDate: dateText(d.publicationDate),
    commencementAt: iso(d.commencementDate),
    commencementDisplay: dateText(d.commencementDate),
    lastDayExpressInterestAt: iso(d.interestDate, d.interestTime),
    lastDayExpressInterestDisplay: `${dateText(d.interestDate)}, ${timeText(d.interestTime)}`,
    rounds: d.rounds.map((r, i) => ({
      start: iso(r.startDate, r.startTime),
      end: iso(r.endDate, r.endTime),
      startDisplay: `${dateText(r.startDate)}, ${timeText(r.startTime)}`,
      endDisplay: `${dateText(r.endDate)}, ${timeText(r.endTime)}`,
      sitesRange: `${ranges[i].first} - ${ranges[i].last}`,
    })),
  }
}

/* ---------- Checks ---------- */

/** @returns {{ field: string, message: string }[]} everything that blocks submission */
export function checkAuction(d, { kind, isCorrigendum, reason, takenNumbers = [] }) {
  const out = []
  const add = (field, message) => out.push({ field, message })

  if (!d.num) add('number', 'Enter the auction number.')
  else if (takenNumbers.includes(shortNumber(d))) add('number', `${shortNumber(d)} already exists. Check the number and financial year.`)
  if (!d.publicationDate) add('publicationDate', 'Choose the publication date.')
  if (!d.documents.length) add('documents', 'Add at least one PDF.')

  if (isCorrigendum) {
    if (!reason) add('reason', 'Choose the reason for this corrigendum.')
    if (!d.documents.some((x) => x.type === 'corrigendum' && x.isNew)) add('documents', 'Add the PDF of this corrigendum.')
  }
  if (kind === 'pdf') return out

  if (!d.commencementDate) add('commencementDate', 'Choose the date of commencement.')
  else if (d.publicationDate && d.publicationDate > d.commencementDate) add('commencementDate', 'Commencement cannot be before the publication date.')
  if (!d.interestDate) add('interestDate', 'Choose the last day to express interest.')
  else if (!d.interestTime) add('interestDate', 'Choose the closing time to express interest.')
  else if (d.commencementDate && d.interestDate <= d.commencementDate) add('interestDate', 'The last day to express interest must be after commencement.')

  if (!d.sites.length) add('sites', 'Upload the site list.')
  if (!d.rounds.length) add('rounds', 'Choose the number of bidding rounds.')

  const ranges = roundRanges(d.rounds, d.sites.length)
  d.rounds.forEach((r, i) => {
    const name = `Round ${i + 1}`
    if (!r.startDate || !r.endDate) return add('rounds', `${name}: choose the start and end dates.`)
    if (!r.startTime || !r.endTime) return add('rounds', `${name}: choose the start and end times.`)
    const start = iso(r.startDate, r.startTime)
    if (iso(r.endDate, r.endTime) <= start) add('rounds', `${name}: bidding must end after it starts.`)
    if (i === 0 && d.interestDate && start <= iso(d.interestDate, d.interestTime)) add('rounds', 'Round 1 must start after the last day to express interest.')
    const prev = d.rounds[i - 1]
    if (prev?.startDate && start < iso(prev.startDate, prev.startTime)) add('rounds', `${name} starts before Round ${i}.`)
    if (d.sites.length && ranges[i].last < ranges[i].first) add('rounds', `${name} has no sites.`)
  })
  return out
}

// "18", "(22.60+18.60)/2" -> number; anything else -> null
export function measure(text) {
  const m = String(text ?? '').replace(/\s/g, '').match(/^\(?([\d.]+(?:\+[\d.]+)*)\)?(?:\/(\d+))?$/)
  if (!m) return null
  const value = m[1].split('+').reduce((sum, n) => sum + Number(n), 0) / Number(m[2] || 1)
  return Number.isFinite(value) ? value : null
}

const letters = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '')

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length]
}

/** The closest allowed value, if there is a believable one. */
export function suggest(value, list) {
  const v = letters(value)
  // 8th Phase is never a misspelling of 9th Phase
  const digits = (s) => s.replace(/\D/g, '')
  const [best] = list.filter((item) => digits(item) === digits(v)).map((item) => ({ item, d: distance(v, letters(item)) })).sort((a, b) => a.d - b.d)
  return best && best.d <= Math.max(2, v.length * 0.25) ? best.item : null
}

const isBlank = (v) => String(v ?? '').trim() === ''

/** A total or a note under the list, not a site. */
export const isNotASite = (r) => isBlank(r.siteNo) && isBlank(r.layout) && isBlank(r.type)

/**
 * Put right the mistakes that have only one sensible answer. Everything changed is listed, never silent.
 * @returns {{ rows: object[], fixes: { row: number, column: string, value: string, message: string }[] }}
 */
export function fixSites(rows) {
  const fixes = []
  const label = (key) => SITE_COLUMNS.find((c) => c.key === key).label
  const sites = rows.filter((r) => {
    if (isNotASite(r)) fixes.push({ row: r.row, column: 'Whole row', value: SITE_COLUMNS.map((c) => r[c.key]).filter((v) => !isBlank(v)).join(', '), message: 'Left out, because it is not a site' })
    return !isNotASite(r)
  }).map((r) => ({ ...r }))
  const set = (r, key, to) => {
    fixes.push({ row: r.row, column: label(key), value: String(r[key] ?? ''), message: `Changed to ${to}` })
    r[key] = to
  }

  // A few serial numbers are blank or repeated and the rest count up in order. A number that is only
  // out of sequence is left alone, because it may mean a site is missing from the list.
  const wrong = sites.filter((r, i) => Number(r.slNo) !== i + 1)
  const unclear = (r) => !Number.isInteger(Number(r.slNo)) || isBlank(r.slNo) || sites.some((x) => x !== r && Number(x.slNo) === Number(r.slNo))
  if (wrong.length <= Math.max(1, sites.length * 0.1) && wrong.every(unclear)) wrong.forEach((r) => set(r, 'slNo', String(sites.indexOf(r) + 1)))

  for (const r of sites) {
    for (const [key, list] of [['type', ['Corner', 'Intermediate']], ['siteSize', ['Regular', 'Odd']], ['layout', LAYOUTS]]) {
      if (isBlank(r[key]) || r[key] instanceof Date || list.includes(r[key])) continue
      const match = suggest(r[key], list)
      if (match && distance(letters(r[key]), letters(match)) <= Math.min(2, Math.ceil(letters(r[key]).length * 0.25))) set(r, key, match)
    }
    if (r.lat >= 77.2 && r.lat <= 78 && r.lng >= 12.7 && r.lng <= 13.4) {
      const { lat, lng } = r
      set(r, 'lat', lng)
      set(r, 'lng', lat)
    }
    const area = measure(r.eToW) * measure(r.nToS)
    if (isBlank(r.totalArea) && area > 0) set(r, 'totalArea', String(Number(area.toFixed(2))))
  }
  return { rows: sites, fixes }
}

/**
 * Check every row and report every problem at once.
 * `errors` block the upload; `warnings` ask staff to look again.
 * `missing` lists the columns the file does not have, so they are reported once and not on every row.
 */
export function checkSites(rows, missing = []) {
  const errors = []
  const warnings = []
  const blank = (v) => String(v ?? '').trim() === ''
  const seen = new Map()

  for (const { key, label, required } of SITE_COLUMNS) {
    if (missing.includes(key) && required) errors.push({ row: null, column: label, value: '', message: 'The file has no such column. Add it, using the heading in the template.' })
  }

  rows.forEach((r, i) => {
    const row = r.row ?? i + 2 // row 1 of the sheet is the header
    const report = (list) => (key, message) => {
      if (missing.includes(key)) return
      const value = r[key] instanceof Date ? r[key].toLocaleDateString('en-GB', { timeZone: 'UTC' }) : r[key]
      list.push({ row, key, column: SITE_COLUMNS.find((c) => c.key === key).label, value: blank(value) ? '' : String(value), message })
    }
    const error = report(errors)
    const warn = report(warnings)

    const fromList = (key, list) => {
      if (blank(r[key])) return error(key, `Choose one of: ${list.join(', ')}.`)
      if (list.includes(r[key])) return
      const match = suggest(r[key], list)
      error(key, match ? `Not in the list. Did you mean “${match}”?` : 'Not in the list.')
    }

    if (blank(r.slNo)) error('slNo', 'Serial number is missing.')
    else if (!Number.isInteger(Number(r.slNo)) || Number(r.slNo) < 1) error('slNo', 'Must be a whole number.')
    else if (seen.has(Number(r.slNo))) error('slNo', `Already used in row ${seen.get(Number(r.slNo))}.`)
    else seen.set(Number(r.slNo), row)

    // Excel turns text such as 12/1 into a date
    const dates = SITE_COLUMNS.filter(({ key }) => r[key] instanceof Date)
    if (dates.length) return dates.forEach(({ key }) => error(key, 'Excel changed this into a date. Type it again as it should be.'))

    if (blank(r.siteNo)) error('siteNo', 'Site number is missing.')
    if (blank(r.layout)) error('layout', 'Layout is missing.')
    else if (!LAYOUTS.includes(r.layout)) {
      const match = suggest(r.layout, LAYOUTS)
      warn('layout', match ? `Is this the same as “${match}”? If so, use that spelling.` : 'Not in our list of layouts yet. Check the spelling.')
    }
    if (ZONES.length && !blank(r.zone)) fromList('zone', ZONES)
    fromList('type', ['Corner', 'Intermediate'])
    fromList('siteSize', ['Regular', 'Odd'])
    for (const key of ['totalArea', 'ratePerSqMtr']) {
      if (!(Number(r[key]) > 0)) error(key, 'Must be a number above zero.')
    }

    if (blank(r.lat) !== blank(r.lng)) error(blank(r.lat) ? 'lat' : 'lng', 'Fill in both latitude and longitude, or leave both blank.')
    else if (blank(r.lat)) !missing.includes('lat') && warn('lat', 'No coordinates. The site will show “Location awaited”.')
    else {
      if (!(r.lat >= 12.7 && r.lat <= 13.4)) error('lat', 'This is outside the Bengaluru area.')
      if (!(r.lng >= 77.2 && r.lng <= 78)) error('lng', 'This is outside the Bengaluru area.')
    }

    const product = measure(r.eToW) * measure(r.nToS)
    if (product && Number(r.totalArea) > 0 && Math.abs(product - r.totalArea) / r.totalArea > 0.01) {
      warn('totalArea', `The dimensions give ${product.toFixed(2)} sq.m. Check which is right.`)
    }
  })

  if (missing.includes('lat') || missing.includes('lng')) {
    warnings.push({ row: null, column: 'Latitude and longitude', value: '', message: 'The file does not have both columns, so sites cannot be shown on the map.' })
  }

  // Gaps, once the numbers themselves are usable
  if (!errors.some((e) => e.column === 'Serial number')) {
    const missing = rows.map((_, i) => i + 1).filter((n) => !seen.has(n))
    if (missing.length) errors.push({ row: null, column: 'Serial number', value: '', message: `Numbers must run from 1 to ${rows.length}. Missing: ${missing.join(', ')}.` })
  }
  return { errors, warnings }
}

/* ---------- What changed ---------- */

const show = (v) => (String(v ?? '').trim() === '' ? 'Blank' : String(v))

/** @returns {{ item: string, field: string, from: string, to: string }[]} */
export function compareSites(before, after) {
  const out = []
  const old = new Map(before.map((s) => [Number(s.slNo), s]))
  for (const s of after) {
    const item = `Site ${s.slNo} (${s.siteNo})`
    const prev = old.get(Number(s.slNo))
    if (!prev) { out.push({ item, field: 'Site', from: 'Not listed', to: 'Added' }); continue }
    old.delete(Number(s.slNo))
    for (const { key, label } of SITE_COLUMNS) {
      if (show(prev[key]) !== show(s[key])) out.push({ item, field: label, from: show(prev[key]), to: show(s[key]) })
    }
  }
  for (const s of old.values()) out.push({ item: `Site ${s.slNo} (${s.siteNo})`, field: 'Site', from: 'Listed', to: 'Removed' })
  return out
}

export function compareAuctions(a, b) {
  const out = []
  const field = (label, from, to) => from !== to && out.push({ item: 'Auction', field: label, from: from || 'Blank', to: to || 'Blank' })
  field('Auction number', auctionNumber(a), auctionNumber(b))
  field('Publication date', dateText(a.publicationDate), dateText(b.publicationDate))
  field('Date of commencement', dateText(a.commencementDate), dateText(b.commencementDate))
  const interest = (d) => d.interestDate && `${dateText(d.interestDate)}, ${timeText(d.interestTime)}`
  field('Last day to express interest', interest(a), interest(b))

  const ra = roundRanges(a.rounds, a.sites.length)
  const rb = roundRanges(b.rounds, b.sites.length)
  for (let i = 0; i < Math.max(a.rounds.length, b.rounds.length); i++) {
    const text = (d, r) => (d.rounds[i] ? `Sites ${r[i].first}–${r[i].last}, ${roundText(d.rounds[i])}` : '')
    field(`Round ${i + 1}`, text(a, ra), text(b, rb))
  }
  field('Map boundaries', a.boundaries?.name, b.boundaries?.name)
  const has = (d, x) => d.documents.some((y) => y.id === x.id)
  b.documents.filter((x) => !has(a, x)).forEach((x) => out.push({ item: 'PDF', field: DOC_TYPES[x.type], from: 'Not listed', to: x.name }))
  a.documents.filter((x) => !has(b, x)).forEach((x) => out.push({ item: 'PDF', field: DOC_TYPES[x.type], from: x.name, to: 'Removed' }))
  return [...out, ...compareSites(a.sites, b.sites)]
}

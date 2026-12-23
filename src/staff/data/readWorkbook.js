/**
 * Reads a whole auction from an Excel file, in the browser. Nothing is sent anywhere.
 * Finds the site list, the bidding rounds and the auction's number and dates wherever they are,
 * so title rows, extra columns and extra sheets are fine.
 */
import readExcelFile from 'read-excel-file/browser'
import { FINANCIAL_YEARS, SITE_COLUMNS, TIMES, isNotASite } from './rules'

const MAX_MB = 5
const MAX_SITES = 2000
const HEADING_SEARCH_ROWS = 20

const letters = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

// Headings are compared without spaces, case or punctuation. Covers the template and BDA's T-16 list.
const HEADINGS = {
  slNo: /^(sl|sr|s|serial)(no|number)$/,
  siteNo: /^site(no|number)$/,
  layout: /^(nameofthe|nameof)?layout(name)?$/,
  layoutDetails: /^layoutdetails?$/,
  zone: /^(bda)?zone(name)?$/,
  type: /^(site)?type(ofsite)?$/,
  siteSize: /^(siteshape|shape|sitesize)$/,
  eToW: /^(east(to)?west|etow|ew)(m|inm|mtrs?|inmtrs?|metres?|inmetres?)?$/,
  nToS: /^(north(to)?south|ntos|ns)(m|inm|mtrs?|inmtrs?|metres?|inmetres?)?$/,
  totalArea: /^(total|site)?area(in)?(sqm|sqmtrs?|sqmts?|sqmetres?|sqmeters?)?$/,
  ratePerSqMtr: /^rate(per|in)?(sqm|sqmtrs?|sqmts?|sqmetres?|sqmeters?)(in)?(rs|inr|rupees)?$/,
  lat: /^lat(itude)?$/,
  lng: /^(long|lng|longitude)$/,
  surveyNo: /^(survey|sy)(no|number)$/,
  contactNumber: /^contact/,
}
const NUMBERS = ['slNo', 'totalArea', 'ratePerSqMtr', 'lat', 'lng']
const CHOICES = { type: ['Corner', 'Intermediate'], siteSize: ['Regular', 'Odd'] }

/** Which columns hold which field, for one possible heading row. BDA's list repeats some headings. */
function matchHeadings(cells, headings = HEADINGS) {
  const columns = {}
  const unused = []
  cells.forEach((cell, i) => {
    const name = letters(cell)
    if (!name) return
    const key = Object.keys(headings).find((k) => headings[k].test(name))
    if (key) (columns[key] ??= []).push(i)
    else unused.push(String(cell).replace(/\s+/g, ' ').trim())
  })
  return { columns, unused, score: Object.keys(columns).length }
}

/** A cell as text, tidied without changing what it says. */
export function clean(key, cell) {
  if (cell === null || cell === undefined) return ''
  if (cell instanceof Date) return cell // reported by checkSites: Excel changed the value
  // 313.94000000000005 is how Excel stores 313.94
  if (typeof cell === 'number') return String(Number(cell.toPrecision(12)))
  const text = String(cell).replace(/\s+/g, ' ').trim()
  if (NUMBERS.includes(key)) return text.replace(/^(₹|rs\.?)\s*/i, '').replace(/,/g, '')
  return CHOICES[key]?.find((c) => letters(c) === letters(text)) ?? text
}

/* ---------- Dates and times ---------- */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const two = (n) => String(n).padStart(2, '0')

/** "3/1/2026", "3rd January 2026" or an Excel date -> "2026-01-03"; anything else -> ''. Day comes first. */
export function readDate(cell) {
  if (cell instanceof Date) return cell.getUTCFullYear() > 2000 ? cell.toISOString().slice(0, 10) : ''
  const m = String(cell ?? '').match(/(\d{1,2})(?:st|nd|rd|th)?[\s./-]+(\d{1,2}|[a-z]{3,9})[\s.,/-]+(\d{4})/i)
  if (!m) return ''
  const day = Number(m[1])
  const month = Number(m[2]) || MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1
  const d = new Date(Date.UTC(Number(m[3]), month - 1, day))
  return d.getUTCDate() === day && d.getUTCMonth() === month - 1 ? d.toISOString().slice(0, 10) : ''
}

/** "11:00 AM", "5 pm", "17:00" or an Excel time -> "17:00"; anything else, or a time staff cannot choose -> ''. */
export function readTime(cell) {
  let mins
  if (cell instanceof Date) mins = cell.getUTCHours() * 60 + cell.getUTCMinutes()
  else if (typeof cell === 'number') mins = Math.round((cell % 1) * 1440)
  else {
    const m = String(cell ?? '').match(/(\d{1,2})[:.](\d{2})\s*([ap])?\.?m?|(\d{1,2})\s*([ap])\.?m/i)
    if (!m) return ''
    const h = Number(m[1] ?? m[4])
    const half = (m[3] ?? m[5])?.toLowerCase()
    mins = (half && h <= 12 ? (h % 12) + (half === 'p' ? 12 : 0) : h) * 60 + Number(m[2] ?? 0)
  }
  const time = `${two(Math.floor(mins / 60))}:${two(mins % 60)}`
  return TIMES.includes(time) ? time : ''
}

/* ---------- Number, dates and rounds ---------- */

const isBlank = (v) => v === null || v === undefined || String(v).trim() === ''
const shown = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v))
const NUMBER = /T\s*-\s*(\d{1,3})\s*[/_-]\s*(\d{4}-\d{2})/i

const DETAILS = [
  { field: 'publicationDate', label: 'Publication date', test: /^(publicationdate|dateofpublication|publishedon)$/, read: readDate },
  { field: 'commencementDate', label: 'Date of commencement', test: /^(dateof)?commencement(date)?(ofeauction)?$/, read: readDate },
  { field: 'interestDate', label: 'Last day to express interest', test: /^last(day|date)(to|for|of)?express(ing)?(of)?interest$/, read: readDate },
  { field: 'interestTime', label: 'Closing time to express interest', test: /^closingtime(to|for)?(express(ing)?interest)?$/, read: readTime },
]
const ROUND_HEADINGS = {
  round: /^(bidding)?round(no|number)?$/,
  first: /^(first|from)site(no|number)?$/,
  last: /^(last|to)site(no|number)?$/,
  startDate: /^start(s|ing)?(date|on)$/,
  startTime: /^start(s|ing)?(time|at)$/,
  endDate: /^end(s|ing)?(date|on)$/,
  endTime: /^end(s|ing)?(time|at)$/,
}

/** @returns what was found; a field that is not in the file is left out, one that cannot be read is ''. */
function readDetails(sheets, siteList, fileName) {
  const found = {}
  const notes = []
  const note = (row, column, value, message) => notes.push({ row, column, value: isBlank(value) ? '' : shown(value), message })
  const parts = sheets
    .filter((s) => !/how to|guide|instruction/i.test(s.sheet))
    .map((s) => (s.data === siteList.data ? s.data.slice(0, siteList.at) : s.data))

  const everyText = parts.flat(2).filter((c) => typeof c === 'string')
  const number = [...everyText, fileName].map((t) => t.match(NUMBER)).find(Boolean)
  if (number && FINANCIAL_YEARS.includes(number[2])) Object.assign(found, { num: Number(number[1]), fy: number[2] })

  for (const data of parts) {
    data.forEach((cells, r) => cells.forEach((cell, c) => {
      const detail = typeof cell === 'string' && DETAILS.find((x) => x.test.test(letters(cell)))
      if (!detail || detail.field in found) return
      const value = cells.slice(c + 1).find((v) => !isBlank(v))
      if (value === undefined) return
      found[detail.field] = detail.read(value)
      if (!found[detail.field]) note(r + 1, detail.label, value, 'This could not be read. Choose it below.')
      // "13 February 2026, 5:00 PM" in one cell
      if (detail.field === 'interestDate' && typeof value === 'string' && readTime(value)) found.interestTime = readTime(value)
    }))
  }
  if (found.interestDate && !('interestTime' in found)) found.interestTime = ''

  for (const data of parts) {
    const at = data.findIndex((cells) => matchHeadings(cells, ROUND_HEADINGS).score >= 4)
    if (at < 0) continue
    const { columns } = matchHeadings(data[at], ROUND_HEADINGS)
    const rounds = []
    let next = 1
    data.slice(at + 1).forEach((cells, i) => {
      const get = (key) => cells[columns[key]?.[0]]
      if (isBlank(get('startDate')) && isBlank(get('last'))) return
      const row = at + i + 2
      const name = `Round ${rounds.length + 1}`
      const read = (key, reader) => {
        const value = reader(get(key))
        if (!value && !isBlank(get(key))) note(row, name, get(key), 'This could not be read. Choose it below.')
        return value
      }
      const last = Number(get('last')) || 0
      if (!isBlank(get('first')) && Number(get('first')) !== next) note(row, name, get('first'), `The first site should be ${next}, so that no site is missed or repeated. We used ${next}.`)
      next = last + 1
      rounds.push({
        last,
        startDate: read('startDate', readDate), startTime: read('startTime', readTime),
        endDate: read('endDate', readDate), endTime: read('endTime', readTime),
      })
    })
    if (rounds.length) {
      const total = siteList.total
      const final = rounds[rounds.length - 1]
      if (final.last !== total) note(null, `Round ${rounds.length}`, final.last || '', `The last site should be ${total}, the number of sites in the list. We used ${total}.`)
      final.last = total
      found.rounds = rounds
      break
    }
  }
  return { found, notes }
}

/** @returns {Promise<{ rows: object[], found: object, notes: object[], missing: string[], unused: string[] }>} */
export async function readWorkbook(file) {
  if (/\.(xls|xlsb|csv|ods)$/i.test(file.name)) throw new Error('Open it in Excel, choose Save As, pick “Excel Workbook (.xlsx)”, then upload that file.')
  if (!/\.(xlsx|xlsm)$/i.test(file.name)) throw new Error('This is not an Excel file. Choose a file that ends in .xlsx.')
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`The file is larger than ${MAX_MB} MB. Remove any pictures from it and try again.`)

  let sheets
  try {
    sheets = await readExcelFile(file)
  } catch {
    throw new Error('The file could not be opened. If it has a password, remove it. Otherwise, save it again in Excel.')
  }

  let best = null
  for (const { sheet, data } of sheets) {
    data.slice(0, HEADING_SEARCH_ROWS).forEach((cells, at) => {
      const found = matchHeadings(cells)
      if (found.score > (best?.score ?? 0)) best = { ...found, sheet, data, at }
    })
  }
  if (!best || best.score < 3) throw new Error('No column headings were found. Use the headings in the template.')

  const rows = []
  best.data.slice(best.at + 1).forEach((cells, i) => {
    const row = { row: best.at + i + 2 } // the row number shown in Excel
    for (const { key } of SITE_COLUMNS) {
      const from = (best.columns[key] ?? []).find((c) => cells[c] !== null && cells[c] !== undefined && cells[c] !== '')
      row[key] = from === undefined ? '' : clean(key, cells[from])
    }
    if (SITE_COLUMNS.some(({ key }) => row[key] !== '')) rows.push(row)
  })
  if (!rows.length) throw new Error('The file has column headings but no sites.')
  if (rows.length > MAX_SITES) throw new Error(`The file has ${rows.length} rows. The most allowed is ${MAX_SITES}.`)

  return {
    rows,
    ...readDetails(sheets, { data: best.data, at: best.at, total: rows.filter((r) => !isNotASite(r)).length }, file.name),
    missing: SITE_COLUMNS.map((c) => c.key).filter((key) => !best.columns[key]),
    unused: [...new Set(best.unused)],
  }
}

/* global process */
/**
 * Builds src/data/archive.json from the local archive folders + the
 * "Auction Number and Date" spreadsheet.
 *
 * Usage:
 *   node scripts/buildArchive.js [archiveDir]
 *   (default archiveDir: ../../archive, i.e. the sibling `eAuction/archive` folder)
 *
 * Re-running is safe: any `url` already present in archive.json for the same
 * auction date + file name is preserved. To move PDFs to another host later,
 * edit the `url` fields in archive.json (or run `node scripts/setArchiveUrls.js`).
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import JSZip from 'jszip'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const archiveDir = path.resolve(process.argv[2] || path.join(__dirname, '../../archive'))
const outFile = path.join(__dirname, '../src/data/archive.json')

const DATE_DIR = /^\d{4}-\d{2}-\d{2}$/
const DOC_EXT = /\.(pdf|png|jpe?g)$/i

// Type guess from the original file name. First match wins.
const TYPE_RULES = [
  [/corrigendum|corr(eng)?[_\-.]|^\d+_corr/i, 'corrigendum'],
  [/epaper|newspaper|indian[-_ ]express|deccan|times/i, 'newspaper'],
  [/handbook|geo[-_ ]?tag|site[s]?[-_ ]?map|maps?_/i, 'geotag'],
  [/sites?[_-]|\d+[_-]?sites?|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-_]\d{4}|e_?auction_\d{2}_\d{4}|auction_\d{2}_\d{4}|e_auction_2026/i, 'other'],
  [/notification|e[-_ ]?auction|bda[-_ ]?auction|bda[_-]?\d+|bulk[_-]?land|villa|^\d+_\d+_/i, 'notification'],
]

function guessType(file) {
  for (const [re, type] of TYPE_RULES) if (re.test(file)) return type
  return 'other'
}

// ---- spreadsheet (xlsx = zip of xml; jszip is already a dependency) ----
function excelSerialToIso(n) {
  const ms = Date.UTC(1899, 11, 30) + Math.round(Number(n)) * 86400000
  return new Date(ms).toISOString().slice(0, 10)
}

async function readAuctionNumbers(dir) {
  const xlsx = fs.readdirSync(dir).find((f) => /\.xlsx$/i.test(f) && !f.startsWith('~$'))
  if (!xlsx) return {}
  const zip = await JSZip.loadAsync(fs.readFileSync(path.join(dir, xlsx)))
  const sharedXml = await zip.file('xl/sharedStrings.xml').async('string')
  const strings = [...sharedXml.matchAll(/<si>(.*?)<\/si>/gs)].map((m) =>
    m[1].replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
  )
  const sheetXml = await zip.file('xl/worksheets/sheet1.xml').async('string')
  const map = {}
  for (const row of sheetXml.matchAll(/<row\b.*?<\/row>/gs)) {
    const vals = [...row[0].matchAll(/<c ([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)].map((c) => {
      const v = /<v>(.*?)<\/v>/.exec(c[2] || '')
      if (!v) return null
      return /t="s"/.test(c[1]) ? strings[Number(v[1])] : v[1]
    })
    const [num, serial] = vals
    if (!serial || isNaN(Number(serial))) continue // header / empty rows
    const iso = excelSerialToIso(serial)
    // Same date may repeat; keep the first real number.
    if (!map[iso] || !/^BDA/i.test(map[iso])) map[iso] = /^BDA/i.test(num || '') ? num.trim() : null
  }
  return map
}

// ---- main ----
const numbers = await readAuctionNumbers(archiveDir)
const previous = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : []
const prevUrl = new Map()
for (const a of previous) for (const d of a.documents) if (d.url) prevUrl.set(`${a.date}|${d.file}`, d.url)

const auctions = []
for (const group of fs.readdirSync(archiveDir)) {
  const groupPath = path.join(archiveDir, group)
  if (!fs.statSync(groupPath).isDirectory()) continue
  for (const dateDir of fs.readdirSync(groupPath)) {
    if (!DATE_DIR.test(dateDir)) continue
    const dirPath = path.join(groupPath, dateDir)
    const files = fs.readdirSync(dirPath).filter((f) => DOC_EXT.test(f)).sort()
    auctions.push({
      date: dateDir,
      number: numbers[dateDir] ?? null,
      documents: files.map((file) => ({
        file,
        type: guessType(file),
        url: prevUrl.get(`${dateDir}|${file}`) || '',
      })),
    })
  }
}
auctions.sort((a, b) => b.date.localeCompare(a.date))

fs.mkdirSync(path.dirname(outFile), { recursive: true })
fs.writeFileSync(outFile, JSON.stringify(auctions, null, 2) + '\n')

const docCount = auctions.reduce((n, a) => n + a.documents.length, 0)
const noUrl = auctions.reduce((n, a) => n + a.documents.filter((d) => !d.url).length, 0)
console.log(`Wrote ${auctions.length} auctions, ${docCount} documents (${noUrl} without a URL) -> ${path.relative(process.cwd(), outFile)}`)
const folderDates = new Set(auctions.map((a) => a.date))
for (const d of Object.keys(numbers)) if (!folderDates.has(d)) console.warn(`  note: spreadsheet date ${d} has no folder`)
for (const a of auctions) if (!a.number) console.warn(`  note: ${a.date} has no auction number`)

/* global process */
/**
 * Fills the `url` of each document in src/data/archive.json.
 *
 * Usage:
 *   node scripts/setArchiveUrls.js map.json         # { "<file name>": "<url>", ... }
 *   node scripts/setArchiveUrls.js --base https://host/path/   # url = base + file name
 *
 * Use this when PDFs move (e.g. Google Drive -> BDA servers). Only `url` changes.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/archive.json')
const args = process.argv.slice(2)
const data = JSON.parse(fs.readFileSync(file, 'utf8'))

let resolve
if (args[0] === '--base') {
  const base = args[1].endsWith('/') ? args[1] : args[1] + '/'
  resolve = (name) => base + encodeURIComponent(name)
} else {
  const map = JSON.parse(fs.readFileSync(args[0], 'utf8'))
  resolve = (name) => map[name]
}

let set = 0
const missing = []
for (const a of data) {
  for (const d of a.documents) {
    const url = resolve(d.file)
    if (url) { d.url = url; set++ } else missing.push(`${a.date} ${d.file}`)
  }
}
fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
console.log(`Set ${set} urls; ${missing.length} missing`)
missing.forEach((m) => console.log('  missing:', m))

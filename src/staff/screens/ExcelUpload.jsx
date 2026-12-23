import { useState } from 'react'
import { LAYOUTS, checkSites, fixSites, shortNumber } from '../data/rules'
import { clean, readWorkbook } from '../data/readWorkbook'
import templateUrl from '../files/bda-auction-template.xlsx?url'
import goodUrl from '../files/made-up-auction.xlsx?url'
import mistakesUrl from '../files/made-up-auction-with-mistakes.xlsx?url'

const MADE_UP = [
  { url: goodUrl, name: 'made-up-auction.xlsx', label: '40 sites, no mistakes' },
  { url: mistakesUrl, name: 'made-up-auction-with-mistakes.xlsx', label: '40 sites, with mistakes' },
]
const CHOICES = { type: ['Corner', 'Intermediate'], siteSize: ['Regular', 'Odd'] }

/**
 * One Excel file fills in the whole auction. Obvious mistakes are put right and listed; anything
 * else is asked here, next to the mistake, so nobody has to go back to Excel.
 * `only` is the auction a corrigendum is for; a file for another auction is refused.
 */
export default function ExcelUpload({ data, only, error, onUse }) {
  const [file, setFile] = useState(null) // { name, rows, fixes, found, notes, missing, unused, used } or { name, problem }
  const [reading, setReading] = useState(false)
  const result = file?.rows && checkSites(file.rows, file.missing)
  const errors = result?.errors ?? []
  const has = data.sites.length > 0

  const use = (f) => {
    onUse(f.rows.map(({ row, ...site }) => site), f.name, f.found) // eslint-disable-line no-unused-vars
    setFile({ ...f, used: true })
  }

  const read = async (name, getFile) => {
    setFile(null)
    setReading(true)
    try {
      const book = await readWorkbook(await getFile())
      if (only && book.found.num && shortNumber(book.found) !== only) throw new Error(`It is for ${shortNumber(book.found)}, but this corrigendum is for ${only}.`)
      const next = { name, ...book, ...fixSites(book.rows) }
      if (checkSites(next.rows, next.missing).errors.length) setFile(next)
      else use(next)
    } catch (e) {
      setFile({ name, problem: e.message })
    }
    setReading(false)
  }
  const choose = (e) => {
    const chosen = e.target.files[0]
    e.target.value = '' // so the same file can be chosen again
    if (chosen) read(chosen.name, () => chosen)
  }
  const tryMadeUp = ({ url, name }) => read(name, async () => new File([await (await fetch(url)).blob()], name))

  const correct = (e, typed) => {
    const value = clean(e.key, typed)
    if (value === '' || value === e.value) return
    setFile((f) => ({
      ...f,
      rows: f.rows.map((r) => (r.row === e.row ? { ...r, [e.key]: value } : r)),
      fixes: [...f.fixes, { row: e.row, column: e.column, value: e.value, message: `You changed it to ${value}` }],
    }))
  }

  const absent = [
    ['auction number', data.num], ['publication date', data.publicationDate], ['date of commencement', data.commencementDate],
    ['last day to express interest', data.interestDate], ['bidding rounds', data.rounds.length],
  ].filter(([, value]) => !value).map(([name]) => name)
  const warnings = file?.rows ? [...file.notes, ...result.warnings] : []

  return (
    <section className={`sp-card ${error ? 'has-error' : ''}`}>
      <h2>Excel file</h2>
      {has
        ? <p><strong>{data.sites.length} sites</strong> from {data.sitesFile}</p>
        : <p className="sp-muted">Upload the auction’s Excel file. It fills in the number, dates, bidding rounds and sites for you.</p>}

      <div className="sp-buttons">
        <label className={`sp-btn sp-file ${has || file ? '' : 'sp-btn-main'}`}>
          {has ? 'Replace Excel file' : 'Choose Excel file'}
          <input type="file" accept=".xlsx,.xlsm,.xls,.csv" onChange={choose} />
        </label>
        <a className="sp-link" href={templateUrl} download="bda-auction-template.xlsx">Download the template</a>
      </div>

      {!file && !reading && !has && (
        <div className="sp-samples">
          <p>No file to hand? Try a made-up auction:</p>
          <ul className="sp-files">
            {MADE_UP.map((f) => (
              <li key={f.name}>
                <span>{f.label}</span>
                <span className="sp-buttons">
                  <button type="button" className="sp-link" aria-label={`Try the auction: ${f.label}`} onClick={() => tryMadeUp(f)}>Try it</button>
                  <a className="sp-link" href={f.url} download={f.name} aria-label={`Download the auction: ${f.label}`}>Download</a>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div role="status">
        {reading && <p className="sp-muted">Reading the file…</p>}
        {file && (
          <div className={`sp-note ${file.problem ? 'sp-note-red' : errors.length ? 'sp-note-amber' : 'sp-note-green'}`}>
            <strong>
              {file.problem
                ? `${file.name} was not used. ${file.problem}`
                : file.used
                  ? `Filled in from ${file.name}. ${absent.length ? `Not in the file: ${absent.join(', ')}. Add ${absent.length === 1 ? 'this' : 'these'} below.` : 'Check the details below.'}`
                  : errors.length
                    ? `${file.name} has ${file.rows.length} sites. Correct ${errors.length === 1 ? 'one thing' : `${errors.length} things`} to continue.`
                    : `All corrected. ${file.rows.length} sites are ready to use.`}
            </strong>
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <>
          <Table
            rows={errors}
            heading="What is wrong"
            last="Correct it here"
            action={(e) => (e.row
              ? <Correct key={`${e.row}${e.key}${e.value}`} error={e} site={file.rows.find((r) => r.row === e.row)} onChange={(typed) => correct(e, typed)} />
              : 'Correct this in Excel, then upload the file again')}
          />
          <p className="sp-hint">Corrections are made here only. Your Excel file is not changed.</p>
        </>
      )}
      {file?.rows && !file.used && (
        <div className="sp-buttons">
          <button type="button" className="sp-btn sp-btn-main" disabled={errors.length > 0} onClick={() => use(file)}>Fill in the auction</button>
          <button type="button" className="sp-btn" onClick={() => setFile(null)}>Cancel</button>
        </div>
      )}

      {warnings.length > 0 && (
        <>
          <h3>Please check</h3>
          <Table rows={warnings} heading="What to check" group />
        </>
      )}
      {file?.fixes?.length > 0 && (
        <details className="sp-details" open={!file.used}>
          <summary>{file.fixes.length === 1 ? '1 correction' : `${file.fixes.length} corrections`} made to the site list</summary>
          <Table rows={file.fixes} heading="Correction" group />
        </details>
      )}
      {file?.unused?.length > 0 && <p className="sp-hint">Columns not used: {file.unused.join(', ')}</p>}
      {error && !file && <p className="sp-error">{error}</p>}
    </section>
  )
}

function Correct({ error, site, onChange }) {
  const label = `${error.column} for row ${error.row}, site ${site.siteNo || 'number missing'}`
  if (CHOICES[error.key]) {
    return (
      <select aria-label={label} defaultValue="" onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>Choose</option>
        {CHOICES[error.key].map((c) => <option key={c}>{c}</option>)}
      </select>
    )
  }
  return (
    <input
      type="text" aria-label={label} defaultValue={error.value} list={error.key === 'layout' ? 'sp-layouts' : undefined}
      onBlur={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}

const ROWS_SHOWN = 6

/** With `group`, the same thing on many rows is shown once, with its row numbers. */
function Table({ rows, heading, last, action, group }) {
  const groups = new Map()
  rows.forEach((e, i) => {
    const key = group ? [e.column, e.value, e.message].join('|') : `${e.row}|${e.column}|${i}`
    if (!groups.has(key)) groups.set(key, { ...e, at: [] })
    if (e.row) groups.get(key).at.push(e.row)
  })
  const rowText = (at) => {
    if (!at.length) return '–'
    const more = at.length - ROWS_SHOWN
    return at.slice(0, ROWS_SHOWN).join(', ') + (more > 0 ? ` and ${more} more` : '')
  }
  return (
    <div className="sp-scroll">
      <table className="sp-table">
        <thead><tr><th>Excel row</th><th>Column</th><th>In the file</th><th>{heading}</th>{action && <th>{last}</th>}</tr></thead>
        <tbody>
          {[...groups].map(([key, e]) => (
            <tr key={key}>
              <td>{rowText(e.at)}</td><td>{e.column}</td><td>{e.value || 'Blank'}</td><td>{e.message}</td>
              {action && <td className="sp-correct">{action(e)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {action && <datalist id="sp-layouts">{LAYOUTS.map((l) => <option key={l} value={l} />)}</datalist>}
    </div>
  )
}

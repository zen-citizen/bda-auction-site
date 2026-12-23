import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { isEditable, liveVersion, useStore, workingVersion } from '../store'
import {
  CORRIGENDUM_REASONS, DOC_TYPES, FINANCIAL_YEARS, MAX_PDF_MB, MAX_ROUNDS, NUMBER_PREFIX, TIMES,
  auctionNumber, compareAuctions, dateText, roundRanges, roundText, shortNumber, splitRounds, timeText,
} from '../data/rules'
import { Changes, Field } from '../parts'
import ExcelUpload from './ExcelUpload'

const DETAIL_FIELDS = ['number', 'publicationDate', 'commencementDate', 'interestDate']
const detailsDone = (d) => Boolean(d.num && d.publicationDate && d.commencementDate && d.interestDate && d.interestTime)
const roundsDone = (d) => d.rounds.length > 0 && d.rounds.every((r) => r.startDate && r.startTime && r.endDate && r.endTime)

export default function AuctionForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  const auction = store.get(id)
  const v = auction && workingVersion(auction)
  const [checked, setChecked] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const [tried, setTried] = useState({}) // sections where Done was pressed, so their mistakes show
  const [editing, setEditing] = useState({}) // which filled-in sections are open for changes

  if (!isEditable(v)) return <Navigate to="/" replace />

  const d = v.data
  const full = auction.kind === 'full'
  const live = liveVersion(auction)
  const isCorrigendum = v.v > 1
  const set = (patch) => store.saveDraft(id, patch)
  const problems = store.problems(auction)
  const errorFor = (field) => (checked || (field === 'rounds' && tried.rounds) || (DETAIL_FIELDS.includes(field) && tried.details) ? problems.filter((p) => p.field === field).map((p) => p.message).join(' ') : '')

  // Anything not in the file stays as it was
  const fillIn = (sites, sitesFile, found) => {
    const { num, fy, ...rest } = found
    // Keep the rounds as they are when the number of sites has not changed
    const rounds = sites.length === d.sites.length ? d.rounds : splitRounds(d.rounds, d.rounds.length, sites.length)
    const next = { ...d, rounds, ...rest, ...(num && !isCorrigendum ? { num, fy } : {}), sites, sitesFile }
    set(next)
    setEditing({ details: !detailsDone(next), rounds: !roundsDone(next) })
    store.record(auction, 'Uploaded a site list', `${sitesFile}, ${sites.length} sites`)
  }

  const started = !full || d.sites.length > 0
  const open = {
    details: editing.details ?? !detailsDone(d),
    rounds: editing.rounds ?? !roundsDone(d),
  }
  // A summary cannot show a mistake next to its field, so open the section that has one
  if (checked) {
    if (problems.some((p) => p.field === 'rounds')) open.rounds = true
    if (problems.some((p) => DETAIL_FIELDS.includes(p.field))) open.details = true
  }
  // Edits are already saved. Done checks the section, then goes back to its summary
  const done = (section) => {
    const wrong = problems.some((p) => (section === 'rounds' ? p.field === 'rounds' : DETAIL_FIELDS.includes(p.field)))
    setTried({ ...tried, [section]: wrong })
    if (wrong) return
    setEditing({ ...editing, [section]: false })
    requestAnimationFrame(() => document.getElementById(`change-${section}`)?.focus())
  }

  const markReady = () => {
    if (problems.length) {
      setChecked(true)
      requestAnimationFrame(() => document.getElementById('sp-problems')?.focus())
      return
    }
    store.markReady(auction)
    navigate('/')
  }

  const dateField = (field, label, hint) => (
    <Field id={field} label={label} error={errorFor(field)} hint={d[field] ? `Shown as ${dateText(d[field])}` : hint}>
      {(p) => <input type="date" {...p} value={d[field]} onChange={(e) => set({ [field]: e.target.value })} />}
    </Field>
  )

  return (
    <>
      <Link to="/" className="sp-back">← Auctions</Link>
      <div className="sp-title">
        <div>
          <h1>{isCorrigendum ? `Corrigendum to ${shortNumber(d)}` : auctionNumber(d) || (full ? 'New auction' : 'New auction, PDFs only')}</h1>
          <p>{isCorrigendum ? 'The live version stays on the website until this is published.' : 'Changes are saved as you go.'}</p>
        </div>
      </div>

      {checked && problems.length > 0 && (
        <div className="sp-note sp-note-red" id="sp-problems" tabIndex={-1} role="alert">
          <strong>Fix {problems.length === 1 ? 'this' : `these ${problems.length} things`} first</strong>
          <ul>{problems.map((p, i) => <li key={i}>{p.message}</li>)}</ul>
        </div>
      )}

      {isCorrigendum && (
        <section className="sp-card">
          <h2>Reason for the corrigendum</h2>
          <div className="sp-grid">
            <Field id="reason" label="Reason" error={errorFor('reason')}>
              {(p) => (
                <select {...p} value={v.reason} onChange={(e) => store.saveDraft(id, {}, { reason: e.target.value })}>
                  <option value="">Choose a reason</option>
                  {CORRIGENDUM_REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
              )}
            </Field>
            <Field id="reasonDetail" label="Note (optional)" hint="Not shown to citizens">
              {(p) => <input type="text" maxLength={200} {...p} value={v.reasonDetail ?? ''} onChange={(e) => store.saveDraft(id, {}, { reasonDetail: e.target.value })} />}
            </Field>
          </div>
        </section>
      )}

      {full && <ExcelUpload data={d} only={isCorrigendum ? shortNumber(d) : ''} error={errorFor('sites')} onUse={fillIn} />}

      {started && (full && !open.details ? (
        <Filled id="change-details" title="Auction number and dates" onChange={() => setEditing({ ...editing, details: true })} rows={[
          ['Auction number', auctionNumber(d)],
          ['Publication date', dateText(d.publicationDate)],
          ['Date of commencement', dateText(d.commencementDate)],
          ['Last day to express interest', `${dateText(d.interestDate)}, ${timeText(d.interestTime)}`],
        ]} />
      ) : (
      <section className="sp-card">
        <h2>Auction number and dates</h2>
        <div className="sp-grid">
          <Field id="num" label="Auction number" error={errorFor('number')} hint={isCorrigendum ? 'The number stays the same in a corrigendum' : 'Type only the number after T-'}>
            {(p) => (
              <div className="sp-number">
                <span>{NUMBER_PREFIX}</span>
                <input
                  {...p} type="text" inputMode="numeric" maxLength={3} disabled={isCorrigendum} value={d.num}
                  onChange={(e) => set({ num: Number(e.target.value.replace(/\D/g, '')) || '' })}
                />
                <span>/</span>
                <select aria-label="Financial year" disabled={isCorrigendum} value={d.fy} onChange={(e) => set({ fy: e.target.value })}>
                  {FINANCIAL_YEARS.map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>
            )}
          </Field>
          {dateField('publicationDate', 'Publication date', 'As printed on the notification')}
          {full && dateField('commencementDate', 'Date of commencement', 'When people can start expressing interest')}
          {full && (
            <div className="sp-pair">
              {dateField('interestDate', 'Last day to express interest')}
              <TimeSelect id="interestTime" label="Closing time" value={d.interestTime} onChange={(interestTime) => set({ interestTime })} />
            </div>
          )}
        </div>
        {full && <Done onClick={() => done('details')} />}
      </section>
      ))}

      {full && started && (
        <>
          {open.rounds ? <Rounds data={d} error={errorFor('rounds')} set={set} onDone={() => done('rounds')} /> : (
            <Filled id="change-rounds" title="Bidding rounds" onChange={() => setEditing({ ...editing, rounds: true })} rows={roundRanges(d.rounds, d.sites.length).map(({ first, last }, i) => [
              `Round ${i + 1}`, `Sites ${first} – ${last}, ${roundText(d.rounds[i])}`,
            ])} />
          )}
          <Boundaries data={d} set={set} />
        </>
      )}
      {started && <Documents data={d} isCorrigendum={isCorrigendum} error={errorFor('documents')} set={set} />}

      {isCorrigendum && live && (
        <section className="sp-card">
          <h2>What will change</h2>
          <Changes changes={compareAuctions(live.data, d)} />
        </section>
      )}

      <div className="sp-actions">
        {discarding ? (
          <>
            <span>Discard this draft? This cannot be undone.</span>
            <button type="button" className="sp-btn sp-btn-red" onClick={() => { store.discard(auction); navigate('/') }}>Discard</button>
            <button type="button" className="sp-btn" onClick={() => setDiscarding(false)}>Keep</button>
          </>
        ) : (
          <>
            <button type="button" className="sp-link sp-link-red" onClick={() => setDiscarding(true)}>Discard draft</button>
            <span className="sp-spacer" />
            {started && <Link className="sp-btn" to={`/auction/${id}/preview`}>Preview</Link>}
            {started && <button type="button" className="sp-btn sp-btn-main" onClick={markReady}>Mark as ready</button>}
          </>
        )}
      </div>
    </>
  )
}

const Done = ({ onClick }) => <div className="sp-buttons"><button type="button" className="sp-btn" onClick={onClick}>Done</button></div>

/** What the Excel file filled in, to read through rather than retype. */
function Filled({ id, title, rows, onChange }) {
  return (
    <section className="sp-card">
      <div className="sp-filled-head">
        <h2>{title}</h2>
        <button type="button" id={id} className="sp-link" aria-label={`Change ${title.toLowerCase()}`} onClick={onChange}>Change</button>
      </div>
      <dl className="sp-filled">
        {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  )
}

function TimeSelect({ id, label, value, onChange }) {
  return (
    <Field id={id} label={label}>
      {(p) => (
        <select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
          {!value && <option value="" disabled>Choose</option>}
          {TIMES.map((t) => <option key={t} value={t}>{timeText(t)}</option>)}
        </select>
      )}
    </Field>
  )
}

function Rounds({ data, error, set, onDone }) {
  const total = data.sites.length
  const { rounds } = data
  const ranges = roundRanges(rounds, total)
  const change = (i, patch) => set({ rounds: rounds.map((r, n) => (n === i ? { ...r, ...patch } : r)) })

  // Moving one round's last site must leave at least one site for every round after it
  const changeLast = (i, last) =>
    set({ rounds: rounds.map((r, n) => (n === i ? { ...r, last } : n > i ? { ...r, last: Math.min(total, Math.max(r.last, last + n - i)) } : r)) })

  return (
    <section className={`sp-card ${error ? 'has-error' : ''}`}>
      <h2>Bidding rounds</h2>
      {!total ? <p className="sp-muted">Upload the site list first. The rounds share out its sites.</p> : (
        <>
          <div className="sp-short">
            <Field id="roundCount" label="Number of bidding rounds">
              {(p) => (
                <select {...p} value={rounds.length || ''} onChange={(e) => set({ rounds: splitRounds(rounds.map((r) => ({ ...r })), Number(e.target.value), total) })}>
                  <option value="" disabled>Choose</option>
                  {Array.from({ length: Math.min(MAX_ROUNDS, total) }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              )}
            </Field>
          </div>
          {rounds.map((r, i) => {
            const { first, last } = ranges[i]
            const isLast = i === rounds.length - 1
            const most = total - (rounds.length - 1 - i)
            return (
              <fieldset key={i} className="sp-round">
                <legend>Round {i + 1}</legend>
                <div className="sp-round-sites">
                  <div className="sp-field"><label htmlFor={`first-${i}`}>From site</label><output id={`first-${i}`}>{first}</output></div>
                  <Field id={`last-${i}`} label="To site">
                    {(p) => isLast ? <output {...p}>{last}</output> : (
                      <select {...p} value={last} onChange={(e) => changeLast(i, Number(e.target.value))}>
                        {Array.from({ length: Math.max(0, most - first + 1) }, (_, n) => <option key={n}>{first + n}</option>)}
                      </select>
                    )}
                  </Field>
                </div>
                <Field id={`sd-${i}`} label="Starts on">
                  {(p) => <input type="date" {...p} value={r.startDate} onChange={(e) => change(i, { startDate: e.target.value, endDate: !r.endDate || r.endDate === r.startDate ? e.target.value : r.endDate })} />}
                </Field>
                <TimeSelect id={`st-${i}`} label="at" value={r.startTime} onChange={(startTime) => change(i, { startTime })} />
                <Field id={`ed-${i}`} label="Ends on">
                  {(p) => <input type="date" {...p} min={r.startDate} value={r.endDate} onChange={(e) => change(i, { endDate: e.target.value })} />}
                </Field>
                <TimeSelect id={`et-${i}`} label="at" value={r.endTime} onChange={(endTime) => change(i, { endTime })} />
                <p className="sp-hint">Shown as: Sites {first} – {last}, {roundText(r)}</p>
              </fieldset>
            )
          })}
        </>
      )}
      {error && <p className="sp-error">{error}</p>}
      <Done onClick={onDone} />
    </section>
  )
}

function Boundaries({ data, set }) {
  const [problem, setProblem] = useState('')
  const choose = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!/\.kmz$/i.test(file.name)) return setProblem(`${file.name} is not a KMZ file.`)
    setProblem('')
    set({ boundaries: { name: file.name } })
  }
  return (
    <section className="sp-card">
      <h2>Map boundaries <small>Optional</small></h2>
      {data.boundaries ? (
        <ul className="sp-files">
          <li><span>{data.boundaries.name}</span><button type="button" className="sp-link sp-link-red" onClick={() => set({ boundaries: null })}>Remove</button></li>
        </ul>
      ) : <p className="sp-muted">A KMZ file with the outline of each layout. Without it, the map shows only the site markers.</p>}
      <label className="sp-btn sp-file">{data.boundaries ? 'Replace KMZ' : 'Choose KMZ'}<input type="file" accept=".kmz" onChange={choose} /></label>
      {problem && <p className="sp-error" role="alert">{problem}</p>}
    </section>
  )
}

function Documents({ data, isCorrigendum, error, set }) {
  const [type, setType] = useState(isCorrigendum ? 'corrigendum' : 'notification')
  const [problem, setProblem] = useState('')
  const add = (name, size) =>
    set({ documents: [...data.documents, { id: Math.random().toString(36).slice(2), type, name, size, isNew: true }] })

  const choose = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!/\.pdf$/i.test(file.name)) return setProblem(`${file.name} is not a PDF.`)
    if (file.size > MAX_PDF_MB * 1024 * 1024) return setProblem(`${file.name} is larger than ${MAX_PDF_MB} MB.`)
    setProblem('')
    add(file.name, file.size)
  }

  return (
    <section className={`sp-card ${error ? 'has-error' : ''}`}>
      <h2>PDFs</h2>
      <p className="sp-muted">Shown on the All Auctions page once published.</p>
      {data.documents.length > 0 && (
        <ul className="sp-files">
          {data.documents.map((x) => (
            <li key={x.id}>
              <span><strong>{DOC_TYPES[x.type]}</strong> {x.name}</span>
              <button type="button" className="sp-link sp-link-red" aria-label={`Remove ${x.name}`} onClick={() => set({ documents: data.documents.filter((y) => y.id !== x.id) })}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <div className="sp-add">
        <Field id="docType" label="Type of document">
          {(p) => (
            <select {...p} value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(DOC_TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          )}
        </Field>
        <label className="sp-btn sp-file">Choose PDF<input type="file" accept="application/pdf,.pdf" onChange={choose} /></label>
        <button type="button" className="sp-link" onClick={() => add(`sample-${type}.pdf`, 480000)}>Use a sample PDF</button>
      </div>
      <p className="sp-hint">In this demo the file stays on your computer. Only its name is kept.</p>
      {(problem || error) && <p className="sp-error" role="alert">{problem || error}</p>}
    </section>
  )
}

import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { liveVersion, useStore, workingVersion } from '../store'
import {
  DOC_TYPES, auctionNumber, checkSites, compareAuctions, dateText, dateTimeText, roundRanges, roundText, shortNumber, timeText,
} from '../data/rules'
import { Changes, Field, StateChip } from '../parts'

export default function Review() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { get, me, person, approve, sendBack } = useStore()
  const auction = get(id)
  const v = auction && workingVersion(auction)
  const [returning, setReturning] = useState(false)
  const [comment, setComment] = useState('')
  const [missing, setMissing] = useState(false)
  if (!v) return <Navigate to="/" replace />

  const d = v.data
  const live = liveVersion(auction)
  const own = v.submittedBy === me.id
  const canDecide = v.state === 'submitted' && me.role === 'approver' && !own
  const warnings = checkSites(d.sites).warnings
  const ranges = roundRanges(d.rounds, d.sites.length)

  const send = () => {
    if (!comment.trim()) return setMissing(true)
    sendBack(auction, comment.trim())
    navigate('/')
  }

  return (
    <>
      <Link to="/" className="sp-back">← Auctions</Link>
      <div className="sp-title">
        <div>
          <h1>{live ? `Corrigendum to ${shortNumber(d)}` : auctionNumber(d) || 'New auction'}</h1>
          {v.submittedBy && <p>Submitted by {person(v.submittedBy)}, {dateTimeText(v.submittedAt)}</p>}
        </div>
        <StateChip state={v.state} />
      </div>

      {v.reason && <div className="sp-note"><strong>Reason: {v.reason}</strong>{v.reasonDetail && <p>{v.reasonDetail}</p>}</div>}

      {live ? (
        <section className="sp-card"><h2>What will change</h2><Changes changes={compareAuctions(live.data, d)} /></section>
      ) : (
        <section className="sp-card">
          <h2>Details</h2>
          <dl className="sp-dl">
            <dt>Publication date</dt><dd>{dateText(d.publicationDate) || 'Not set'}</dd>
            {auction.kind === 'full' && (
              <>
                <dt>Date of commencement</dt><dd>{dateText(d.commencementDate) || 'Not set'}</dd>
                <dt>Last day to express interest</dt><dd>{d.interestDate ? `${dateText(d.interestDate)}, ${timeText(d.interestTime)}` : 'Not set'}</dd>
                <dt>Sites</dt><dd>{d.sites.length}</dd>
                {d.rounds.map((r, i) => (
                  <div key={i}><dt>Round {i + 1}</dt><dd>Sites {ranges[i].first} – {ranges[i].last}<br />{roundText(r)}</dd></div>
                ))}
                <dt>Map boundaries</dt><dd>{d.boundaries?.name ?? 'None'}</dd>
              </>
            )}
          </dl>
        </section>
      )}

      <section className="sp-card">
        <h2>PDFs</h2>
        <ul className="sp-files">
          {d.documents.map((x) => <li key={x.id}><span><strong>{DOC_TYPES[x.type]}</strong> {x.name}</span></li>)}
        </ul>
      </section>

      {warnings.length > 0 && (
        <details className="sp-card">
          <summary>{warnings.length} site{warnings.length === 1 ? '' : 's'} worth checking</summary>
          <ul>{warnings.map((w, i) => <li key={i}>Site {d.sites[w.row - 2].slNo} ({d.sites[w.row - 2].siteNo}), {w.column.toLowerCase()} {w.value}: {w.message}</li>)}</ul>
        </details>
      )}

      {own && v.state === 'submitted' && me.role === 'approver' && (
        <div className="sp-note">You submitted this, so another approver must review it.</div>
      )}

      {returning && (
        <section className="sp-card">
          <Field id="comment" label="What needs to change?" error={missing && !comment.trim() ? 'Write a comment so the editor knows what to fix.' : ''}>
            {(p) => <textarea rows={3} {...p} autoFocus value={comment} onChange={(e) => setComment(e.target.value)} />}
          </Field>
        </section>
      )}

      <div className="sp-actions">
        <Link className="sp-btn" to={`/auction/${id}/preview`}>Preview</Link>
        <span className="sp-spacer" />
        {canDecide && (returning ? (
          <>
            <button type="button" className="sp-btn" onClick={() => setReturning(false)}>Cancel</button>
            <button type="button" className="sp-btn sp-btn-red" onClick={send}>Send back</button>
          </>
        ) : (
          <>
            <button type="button" className="sp-btn" onClick={() => setReturning(true)}>Send back</button>
            <button type="button" className="sp-btn sp-btn-main" onClick={() => { approve(auction); navigate('/') }}>Approve and publish</button>
          </>
        ))}
      </div>
    </>
  )
}

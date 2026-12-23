import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { liveVersion, useStore, workingVersion } from '../store'
import { dateTimeText, shortNumber } from '../data/rules'
import { Changes, StateChip, download } from '../parts'

export default function History() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { db, me, person, get, restore } = useStore()
  const [restoring, setRestoring] = useState(null)
  const auction = id ? get(id) : null
  const log = id ? db.log.filter((e) => e.auctionId === id) : db.log
  const live = auction && liveVersion(auction)
  const earlier = auction ? auction.versions.filter((v) => v.state === 'replaced').sort((a, b) => b.v - a.v) : []

  const save = () => {
    const rows = [['Date and time', 'Person', 'Action', 'Auction', 'Version', 'Reason or note', 'Submitted by', 'Where', 'What', 'Old value', 'New value']]
    for (const e of log) {
      const base = [dateTimeText(e.at), person(e.who), e.action, e.number, e.v ?? '', e.detail ?? '', e.submittedBy ? person(e.submittedBy) : '']
      if (e.changes.length) e.changes.forEach((c) => rows.push([...base, c.item, c.field, c.from, c.to]))
      else rows.push([...base, '', '', '', ''])
    }
    download('bda-change-history.csv', rows)
  }

  return (
    <>
      <div className="sp-title">
        <div><h1>Change history</h1><p>Entries cannot be edited or deleted.</p></div>
        <button type="button" className="sp-btn" onClick={save} disabled={!log.length}>Download</button>
      </div>

      <div className="sp-field sp-filter">
        <label htmlFor="which">Auction</label>
        <select id="which" value={id} onChange={(e) => navigate(e.target.value ? `/history/${e.target.value}` : '/history')}>
          <option value="">All auctions</option>
          {db.auctions.map((a) => <option key={a.id} value={a.id}>{shortNumber((liveVersion(a) ?? workingVersion(a)).data)}</option>)}
        </select>
      </div>

      {me.role === 'admin' && live && earlier.length > 0 && (
        <section className="sp-card">
          <h2>Versions</h2>
          <ul className="sp-files">
            {[live, ...earlier].map((v) => (
              <li key={v.v}>
                <span>Version {v.v}, approved {dateTimeText(v.approvedAt)}</span>
                {v.state === 'live' ? <StateChip state="live" /> : restoring === v.v ? (
                  <span className="sp-buttons">
                    <button type="button" className="sp-btn sp-btn-red" onClick={() => { restore(auction, v); setRestoring(null) }}>Replace the live version</button>
                    <button type="button" className="sp-btn" onClick={() => setRestoring(null)}>Cancel</button>
                  </span>
                ) : <button type="button" className="sp-link" onClick={() => setRestoring(v.v)}>Put this version back</button>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {log.length ? (
        <ol className="sp-log">
          {log.map((e) => (
            <li key={e.id}>
              <time dateTime={e.at}>{dateTimeText(e.at)}</time>
              <div>
                <p><strong>{person(e.who)}</strong> · {e.action} · {e.auctionId && !id && get(e.auctionId) ? <Link to={`/history/${e.auctionId}`}>{e.number}</Link> : e.number}{e.v > 1 && ` (version ${e.v})`}</p>
                {e.detail && <p className="sp-muted">{e.detail}</p>}
                {e.submittedBy && <p className="sp-muted">Submitted by {person(e.submittedBy)}</p>}
                {e.changes.length > 0 && (
                  <details><summary>{e.changes.length} change{e.changes.length === 1 ? '' : 's'}</summary><Changes changes={e.changes} past /></details>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="sp-empty">Nothing here yet.</p>}
    </>
  )
}

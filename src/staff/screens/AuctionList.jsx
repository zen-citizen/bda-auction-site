import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getAuctionStatus, getNextKeyDate } from '../../config/auctions'
import { liveVersion, useStore, workingVersion } from '../store'
import { auctionNumber, dateText, dateTimeText, shortNumber, toPublicAuction } from '../data/rules'
import { Chip, StateChip } from '../parts'

const NEXT = {
  announced: 'Opens for interest',
  interestOpen: 'Last day to express interest',
  biddingSoon: 'Next round starts',
  biddingLive: 'Round ends',
  closed: 'Ended',
}

export default function AuctionList() {
  const { db, create, startCorrigendum } = useStore()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [choosing, setChoosing] = useState(false)

  const working = db.auctions.map((a) => ({ a, v: workingVersion(a) })).filter((x) => x.v)
  const live = db.auctions.map((a) => ({ a, v: liveVersion(a) })).filter((x) => x.v).map((x) => {
    const pub = x.a.kind === 'full' ? toPublicAuction(x.v.data) : null
    return { ...x, status: pub && getAuctionStatus(pub), next: pub && getNextKeyDate(pub) }
  })
  const current = live.filter((x) => x.status !== 'closed')
  const closed = live.filter((x) => x.status === 'closed')

  const start = (kind) => navigate(`/auction/${create(kind)}/edit`)

  const workRow = ({ a, v }) => (
    <li key={a.id} className="sp-row">
      <div>
        <h3>{shortNumber(v.data)}</h3>
        <p>
          {v.v > 1 ? 'Corrigendum' : a.kind === 'pdf' ? 'New auction, PDFs only' : 'New auction'}
        </p>
      </div>
      <StateChip state={v.state} />
      <Link className={`sp-btn ${v.state === 'ready' ? '' : 'sp-btn-main'}`} to={`/auction/${a.id}/edit`}>
        {v.state === 'ready' ? 'Edit' : 'Continue'}
      </Link>
    </li>
  )

  const liveRow = ({ a, v, status, next }) => (
    <li key={a.id} className="sp-row">
      <div>
        <h3>{auctionNumber(v.data)}</h3>
        <p>
          {a.kind === 'pdf'
            ? `${v.data.documents.length} PDF${v.data.documents.length === 1 ? '' : 's'} on the All Auctions page`
            : `${v.data.sites.length} sites · ${v.data.rounds.length} bidding round${v.data.rounds.length === 1 ? '' : 's'} · ${NEXT[status]}: ${status === 'announced' ? dateText(v.data.commencementDate) : dateTimeText(next.at)}`}
        </p>
        <p className="sp-row-links">
          <Link to={`/auction/${a.id}/preview?live=1`}>See as citizens do</Link>
        </p>
      </div>
      {status
        ? <Chip tone={status === 'closed' ? 'grey' : 'green'}>{t(`home.auction.status.${status}`)}</Chip>
        : <Chip>PDFs only</Chip>}
      {workingVersion(a)
        ? <span className="sp-muted">Corrigendum in progress</span>
        : (
          <button type="button" className="sp-btn" onClick={() => { startCorrigendum(a); navigate(`/auction/${a.id}/edit`) }}>
            Issue corrigendum
          </button>
        )}
    </li>
  )

  return (
    <>
      <div className="sp-title">
        <div>
          <h1>Auctions</h1>
          <p>{current.length === 1 ? '1 auction is' : `${current.length} auctions are`} on the website now.</p>
        </div>
        {!choosing && <button type="button" className="sp-btn sp-btn-main" onClick={() => setChoosing(true)}>New auction</button>}
      </div>

      {choosing && (
        <section className="sp-card sp-choose" aria-label="New auction">
          <h2>What do you want to publish?</h2>
          <div>
            <button type="button" onClick={() => start('full')}>
              <strong>Full auction</strong>
              <span>Dates, bidding rounds, site list and PDFs. Updates the home page and map.</span>
            </button>
            <button type="button" onClick={() => start('pdf')}>
              <strong>PDFs only</strong>
              <span>Adds the PDFs to the All Auctions page, as is done today.</span>
            </button>
          </div>
          <button type="button" className="sp-link" onClick={() => setChoosing(false)}>Cancel</button>
        </section>
      )}

      <section>
        <h2>Not published yet</h2>
        {working.length ? <ul className="sp-rows">{working.map(workRow)}</ul> : <p className="sp-empty">Nothing in progress.</p>}
      </section>
      <section>
        <h2>On the website now</h2>
        {current.length ? <ul className="sp-rows">{current.map(liveRow)}</ul> : <p className="sp-empty">No current auctions.</p>}
      </section>
      {closed.length > 0 && (
        <section>
          <h2>Closed</h2>
          <ul className="sp-rows">{closed.map(liveRow)}</ul>
        </section>
      )}
    </>
  )
}

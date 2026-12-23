import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { CircleMarker, MapContainer, TileLayer, Tooltip } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import AuctionCard from '../../components/AuctionCard'
import '../../pages/Home.css'
import { liveVersion, useStore, workingVersion } from '../store'
import { DOC_TYPES, auctionNumber, dateText, roundRanges, shortNumber, toPublicAuction } from '../data/rules'

export default function Preview() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { get } = useStore()
  const auction = get(id)
  const v = auction && (params.get('live') ? liveVersion(auction) : workingVersion(auction))
  const card = useRef(null)
  // The card is the real one from the public site; its links must not work in a preview
  useEffect(() => { card.current?.setAttribute('inert', '') })
  if (!v) return <Navigate to="/" replace />

  const d = v.data
  const isLive = v.state === 'live'
  const datesReady = d.commencementDate && d.interestDate && d.rounds.length > 0 && d.rounds.every((r) => r.startDate && r.endDate)
  const back = isLive ? '/' : `/auction/${id}/edit`

  return (
    <>
      <Link to={back} className="sp-back">← Back</Link>
      <div className="sp-title">
        <div>
          <h1>{isLive ? 'On the website now' : 'Preview'}: {shortNumber(d)}</h1>
          <p>{isLive ? 'What citizens see today.' : 'What citizens will see once this is published.'}</p>
        </div>
      </div>

      {auction.kind === 'full' && (
        <>
          <h2>Home page</h2>
          {datesReady
            ? <div ref={card} className="sp-preview-card"><AuctionCard auction={toPublicAuction(d)} siteCount={d.sites.length} /></div>
            : <p className="sp-empty">Fill in the dates and bidding rounds to see this.</p>}
          <h2>Sites</h2>
          {d.sites.length ? <Sites data={d} /> : <p className="sp-empty">Upload the site list to see this.</p>}
        </>
      )}

      <h2>All Auctions page</h2>
      <div className="sp-card">
        <p><strong>{dateText(d.publicationDate) || 'Publication date not set'}</strong> <span className="sp-muted">{auctionNumber(d) || 'Number not set'}</span></p>
        <p className="sp-pills">
          {d.documents.length ? d.documents.map((x) => <span key={x.id}>{DOC_TYPES[x.type]}</span>) : <span>No PDFs yet</span>}
        </p>
      </div>
    </>
  )
}

function Sites({ data }) {
  const [all, setAll] = useState(false)
  const ranges = roundRanges(data.rounds, data.sites.length)
  const located = data.sites.filter((s) => s.lat && s.lng)
  const bounds = located.map((s) => [Number(s.lat), Number(s.lng)])
  const roundOf = (n) => ranges.findIndex((r) => n >= r.first && n <= r.last) + 1
  return (
    <>
      {bounds.length > 0 && (
        <div className="sp-map">
          <MapContainer bounds={bounds} boundsOptions={{ padding: [24, 24] }} scrollWheelZoom={false}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
            {located.map((s) => (
              <CircleMarker key={s.slNo} center={[Number(s.lat), Number(s.lng)]} radius={7} pathOptions={{ color: '#fff', weight: 2, fillColor: '#3F51B5', fillOpacity: 1 }}>
                <Tooltip>Site {s.siteNo}, {s.layout}</Tooltip>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      )}
      <div className="sp-scroll">
        <table className="sp-table">
          <thead><tr><th>No.</th><th>Site</th><th>Layout</th><th>Type</th><th className="num">Area (sq.m)</th><th className="num">Rate per sq.m</th><th className="num">Round</th></tr></thead>
          <tbody>
            {(all ? data.sites : data.sites.slice(0, 10)).map((s) => (
              <tr key={s.slNo}>
                <td>{s.slNo}</td><td>{s.siteNo}</td><td>{s.layout}</td><td>{s.type}</td>
                <td className="num">{s.totalArea}</td><td className="num">₹{Number(s.ratePerSqMtr).toLocaleString('en-IN')}</td><td className="num">{roundOf(Number(s.slNo)) || '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.sites.length > 10 && <button type="button" className="sp-link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${data.sites.length} sites`}</button>}
    </>
  )
}

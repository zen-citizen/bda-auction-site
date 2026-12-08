import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { auctionSchedule, getRoundStatus, formatRoundDates } from '../config/auctionSchedule'
import './AuctionTimeline.css'

const COLLAPSE_AFTER = 3

// Total number of sites from per-round ranges like "1 - 42"
function totalSites(rounds) {
  return rounds.reduce((sum, r) => {
    const m = String(r.sitesRange).match(/(\d+)\s*-\s*(\d+)/)
    return m ? sum + (Number(m[2]) - Number(m[1]) + 1) : sum
  }, 0)
}

function AuctionTimeline() {
  const { t } = useTranslation()
  const { commencement, lastDayExpressInterest, rounds } = auctionSchedule
  const [expanded, setExpanded] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])

  const statuses = rounds.map((r) => getRoundStatus(r, now))
  // The round to keep in view when collapsed: the live one, else the next one, else the last.
  let focus = statuses.findIndex((s) => s === 'live')
  if (focus === -1) focus = statuses.findIndex((s) => s === 'upcoming')
  if (focus === -1) focus = rounds.length - 1

  const single = rounds.length === 1
  const collapsible = rounds.length > COLLAPSE_AFTER
  const windowStart = Math.max(0, Math.min(focus, rounds.length - COLLAPSE_AFTER))
  const visible = rounds
    .map((round, i) => ({ round, i }))
    .filter(({ i }) => !collapsible || expanded || (i >= windowStart && i < windowStart + COLLAPSE_AFTER))

  const badge = (i) => {
    if (statuses[i] === 'live') return { key: 'live', text: t('home.timeline.status.live') }
    if (statuses[i] === 'upcoming') return { key: 'upcoming', text: t('home.timeline.status.upcoming') }
    if (statuses[i] === 'closed') return { key: 'closed', text: t('home.timeline.status.closed') }
    return null
  }

  return (
    <div className="timeline">
      <div className="timeline-tiles">
        <div className="timeline-tile">
          <span className="timeline-label">{t('home.timeline.commencement')}</span>
          <span className="timeline-value">{commencement}</span>
        </div>
        <div className="timeline-tile">
          <span className="timeline-label">{t('home.timeline.lastDayInterest')}</span>
          <span className="timeline-value">{lastDayExpressInterest}</span>
        </div>
      </div>

      <h2 className="timeline-heading">
        {single ? t('home.timeline.bidding') : t('home.timeline.biddingRounds')}
      </h2>
      <ol className="timeline-rounds">
        {visible.map(({ round, i }) => {
          const b = badge(i)
          return (
            <li key={i} className={`timeline-round ${statuses[i] ? `is-${statuses[i]}` : ''}`}>
              <div className="timeline-round-head">
                <span className="timeline-round-name">
                  {single
                    ? t('home.timeline.allSites', { count: totalSites(rounds) })
                    : t('home.timeline.roundName', { round: i + 1 })}
                </span>
                {!single && (
                  <span className="timeline-round-sites">
                    {t('home.timeline.sites', { sites: round.sitesRange })}
                  </span>
                )}
                {b && <span className={`timeline-badge badge-${b.key}`}>{b.text}</span>}
              </div>
              <div className="timeline-round-dates">
                {formatRoundDates(round)}
              </div>
            </li>
          )
        })}
      </ol>
      {collapsible && (
        <button
          type="button"
          className="timeline-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded
            ? t('home.timeline.showFewer')
            : t('home.timeline.showAll', { count: rounds.length })}
        </button>
      )}
    </div>
  )
}

export default AuctionTimeline

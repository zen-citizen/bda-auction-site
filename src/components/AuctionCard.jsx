import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getAuctionStatus, getRoundStatus, formatRoundDates, DISPOSAL_RULES_URL } from '../config/auctions'
import { getSitesData } from '../lib/sitesData'
import './AuctionCard.css'

const COLLAPSE_AFTER = 3

// Total number of sites from per-round ranges like "1 - 42"
function totalSites(rounds) {
  return rounds.reduce((sum, r) => {
    const m = String(r.sitesRange).match(/(\d+)\s*-\s*(\d+)/)
    return m ? sum + (Number(m[2]) - Number(m[1]) + 1) : sum
  }, 0)
}

/**
 * One eAuction: its number, where it is in its life, its key dates and bidding rounds,
 * and a link to its sites on the map. All dates come from this auction only.
 * `showStatus={false}` when the auction tabs already show the status.
 * `siteCount` is passed in by the staff portal's preview, whose sites are not published yet.
 */
function AuctionCard({ auction, now, showStatus = true, siteCount = getSitesData(auction.id).stats.total }) {
  const { t } = useTranslation()
  const { rounds } = auction
  const [expanded, setExpanded] = useState(false)

  const status = getAuctionStatus(auction, now)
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

  // Which key date is the one to act on now
  const commencementCurrent = status === 'announced'
  const interestCurrent = status === 'interestOpen'
  const interestPast = ['biddingLive', 'biddingSoon', 'closed'].includes(status)

  return (
    <section
      className={`auction-card status-${status}`}
      aria-labelledby={`auction-${auction.id}-title`}
    >
      <header className="auction-card-header">
        <div className="auction-card-heading">
          <h2 id={`auction-${auction.id}-title`} className="auction-card-title">
            {t('home.auction.title', { number: auction.number })}
          </h2>
          <span className="auction-card-published">
            {t('home.auction.published', { date: auction.publicationDate })}
          </span>
          <span className="auction-card-rules">
            <Trans
              i18nKey="home.auction.rules"
              components={{
                1: <a href={DISPOSAL_RULES_URL} target="_blank" rel="noopener noreferrer" />,
              }}
            />
          </span>
        </div>
        {showStatus && (
          <span className={`auction-status auction-status-${status}`}>
            {t(`home.auction.status.${status}`)}
          </span>
        )}
      </header>

      <div className="auction-card-body">
        <div className="auction-card-dates">
          <h3 className="timeline-heading">{t('home.importantDates')}</h3>
          <div className="timeline-tiles">
            <div className={`timeline-tile ${commencementCurrent ? 'is-current' : ''}`}>
              <span className="timeline-label">{t('home.timeline.commencement')}</span>
              <span className="timeline-value">{auction.commencementDisplay}</span>
            </div>
            <div className={`timeline-tile ${interestCurrent ? 'is-current' : ''} ${interestPast ? 'is-past' : ''}`}>
              <span className="timeline-label">{t('home.timeline.lastDayInterest')}</span>
              <span className="timeline-value">{auction.lastDayExpressInterestDisplay}</span>
            </div>
          </div>
          <Link to={`/map?auction=${encodeURIComponent(auction.id)}`} className="auction-card-map-link">
            {t('home.auction.viewSites', { count: siteCount })} →
          </Link>
        </div>

        <div className="auction-card-rounds">
          <h3 className="timeline-heading">
            {single ? t('home.timeline.bidding') : t('home.timeline.biddingRounds')}
          </h3>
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
      </div>
    </section>
  )
}

export default AuctionCard

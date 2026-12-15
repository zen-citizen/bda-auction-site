import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { getNextKeyDate, formatShortDateTime } from '../config/auctions'

/**
 * One tab per auction: its number and the next date to act on ("Express interest by 22 Dec, 17:00").
 * Only the selected auction's details show
 * below, so any number of auctions fits without stacking. Arrow keys move between tabs.
 */
function AuctionTabs({ auctions, selectedId, onSelect, now }) {
  const { t } = useTranslation()
  const refs = useRef({})

  const onKeyDown = (e, index) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    let next = step != null ? (index + step + auctions.length) % auctions.length : null
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = auctions.length - 1
    if (next == null) return
    e.preventDefault()
    const id = auctions[next].id
    onSelect(id)
    refs.current[id]?.focus()
  }

  return (
    <div className="auction-tabs" role="tablist" aria-label={t('home.auctions.tabsLabel')}>
      {auctions.map((auction, i) => {
        const { status, at } = getNextKeyDate(auction, now)
        const selected = auction.id === selectedId
        return (
          <button
            key={auction.id}
            ref={(el) => { refs.current[auction.id] = el }}
            type="button"
            role="tab"
            id={`auction-tab-${auction.id}`}
            aria-selected={selected}
            aria-controls={`auction-panel-${auction.id}`}
            tabIndex={selected ? 0 : -1}
            className={`auction-tab status-${status}`}
            onClick={() => onSelect(auction.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            <span className="auction-tab-number">{auction.number}</span>
            <span className="auction-tab-status">
              {t(`home.auction.nextStep.${status}`, { date: formatShortDateTime(at) })}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default AuctionTabs

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import AuctionInfoIcon from '../components/icons/AuctionInfoIcon'
import DocumentsIcon from '../components/icons/DocumentsIcon'
import MapIcon from '../components/icons/MapIcon'
import ExternalLinkIcon from '../components/icons/ExternalLinkIcon'
import AuctionCard from '../components/AuctionCard'
import AuctionTabs from '../components/AuctionTabs'
import { getCurrentAuctions } from '../config/auctions'
import HowToBid from '../components/HowToBid'
import SiteFooter from '../components/SiteFooter'
import './Home.css'

function Home() {
  const { t } = useTranslation()
  const [now, setNow] = useState(() => Date.now())

  // Re-check statuses every minute so "Live now" flips without a reload
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])

  const current = getCurrentAuctions(now)
  const [selectedId, setSelectedId] = useState(null)
  // Default to the auction that matters most now; keep the user's pick while it is listed
  const selected = current.find((a) => a.id === selectedId) ?? current[0]
  const multiple = current.length > 1

  return (
    <div className="home">
      {/* The visible title lives in the nav bar; keep a page heading for screen readers */}
      <h1 className="sr-only">{t('home.title')}</h1>

      <section
        className="auctions"
        aria-labelledby={multiple ? 'auctions-heading' : `auction-${selected.id}-title`}
      >
        {/* With one auction the card speaks for itself; with several, tabs show each one's next date */}
        {multiple && (
          <>
            <div className="auctions-bar">
              <h2 id="auctions-heading" className="auctions-heading">
                {t('home.auctions.heading')}
              </h2>
            </div>
            <AuctionTabs
              auctions={current}
              selectedId={selected.id}
              onSelect={setSelectedId}
              now={now}
            />
          </>
        )}
        <div
          role={multiple ? 'tabpanel' : undefined}
          id={`auction-panel-${selected.id}`}
          aria-labelledby={multiple ? `auction-tab-${selected.id}` : undefined}
        >
          <AuctionCard key={selected.id} auction={selected} now={now} showStatus={!multiple} />
        </div>
      </section>

      <div className="action-cards">
        <Link to="/map" className="action-card">
          <div className="action-icon">
            <MapIcon size={32} />
          </div>
          <h3>{t('home.actionCards.viewSites.title')}</h3>
          <p>{t('home.actionCards.viewSites.description')}</p>
        </Link>
        <Link to="/info" className="action-card">
          <div className="action-icon">
            <AuctionInfoIcon size={32} />
          </div>
          <h3>{t('home.actionCards.eAuctionInfo.title')}</h3>
          <p>{t('home.actionCards.eAuctionInfo.description')}</p>
        </Link>
        <a
          href="https://kppp.karnataka.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="action-card"
        >
          <div className="action-icon">
            <ExternalLinkIcon size={32} />
          </div>
          <h3>{t('home.actionCards.goToPortal.title')}</h3>
          <p>{t('home.actionCards.goToPortal.description')}</p>
        </a>
        <Link to="/archive" className="action-card">
          <div className="action-icon">
            <DocumentsIcon size={32} />
          </div>
          <h3>{t('home.actionCards.archive.title')}</h3>
          <p>{t('home.actionCards.archive.description')}</p>
        </Link>
      </div>

      <HowToBid />

      <SiteFooter />
    </div>
  )
}

export default Home

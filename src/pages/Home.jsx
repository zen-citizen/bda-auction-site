import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import AuctionInfoIcon from '../components/icons/AuctionInfoIcon'
import DocumentsIcon from '../components/icons/DocumentsIcon'
import MapIcon from '../components/icons/MapIcon'
import ExternalLinkIcon from '../components/icons/ExternalLinkIcon'
import AuctionTimeline from '../components/AuctionTimeline'
import SiteFooter from '../components/SiteFooter'
import './Home.css'

function Home() {
  const { t } = useTranslation()

  return (
    <div className="home">
      <div className="hero">
        <div className="hero-icon">
          <img src="/bda_logo.png" alt="BDA Logo" className="hero-logo" />
        </div>
        <h1>{t('home.title')}</h1>
        <p className="hero-publication">{t('home.publicationNumber')}</p>
        <p className="hero-subtitle">
          {t('home.subtitle')}{' '}
          <a
            href="https://www.bdakarnataka.in/api/media/about-us/pdf_press_release/Conducted_under_BDA_Disposal_of_Corner__Intermediate___Other_Auctionable_Sites_Rules__1984_1769170438464_fbcab00b.pdf"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#3F51B5', textDecoration: 'underline', textUnderlineOffset: '0.25em' }}
          >
            {t('home.sitesRules')}
          </a>
          {t('home.subtitleYear')}
        </p>
      </div>

      <AuctionTimeline />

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

      <SiteFooter />
    </div>
  )
}

export default Home

import { useTranslation } from 'react-i18next'
import { getSessionDate, isMissing } from '../lib/utils'
import { ExternalLink, MapPinOff } from 'lucide-react'
import AreaIcon from './icons/AreaIcon'
import PhoneIcon from './icons/PhoneIcon'
import EWIcon from './icons/EWIcon'
import NSIcon from './icons/NSIcon'
import { getSitesData } from '../lib/sitesData'
import { bdaHelpline } from '../config/contact'
import './SiteDetailsModal.css'

// Optional fields are hidden entirely when no site in the auction's data has a value for them.
// If even one site has a value, the field shows for every site (N/A where missing).
const hasAnyValue = (sites, field) => sites.some((site) => !isMissing(site[field]))

function SiteDetailsModal({ site, auction, onClose }) {
  const { t } = useTranslation()
  
  if (!site) return null

  const auctionSites = getSitesData(auction?.id).sites
  const SHOW_ZONE = hasAnyValue(auctionSites, 'zone')
  const SHOW_SURVEY_NO = hasAnyValue(auctionSites, 'surveyNo')
  const SHOW_SITE_SHAPE = hasAnyValue(auctionSites, 'siteSize')
  const SHOW_TYPE = hasAnyValue(auctionSites, 'type')

  const googleMapsLink = site.googleMapsLink && site.googleMapsLink !== 'NA' && site.googleMapsLink.trim() !== '' 
    ? site.googleMapsLink 
    : null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        
        <div className="modal-header-sticky">
          <h2>{t('siteDetails.title')}</h2>
          <div className="modal-site-number">{t('siteList.siteNumber')}{site.slNo}</div>
        </div>
        
        <div className="site-details">
          {!site.hasCoordinates && (
            <div className="site-location-pending" role="note">
              <MapPinOff size={18} aria-hidden="true" />
              <div>
                <strong>{t('siteDetails.locationPending.title')}</strong>
                <p>{t('siteDetails.locationPending.body')}</p>
              </div>
            </div>
          )}
          {/* Basic Information Section */}
          <div className="detail-section">
            <h3 className="section-title">{t('siteDetails.basicInfo.title')}</h3>
            {/* Skip the "link unavailable" row when the location-awaited note already explains it */}
            {(googleMapsLink || site.hasCoordinates) && (
            <div className="detail-row">
              <span className="detail-label">
                {googleMapsLink ? (
                  <a 
                    href={googleMapsLink} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="link-external"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    <ExternalLink size={16} />
                    {t('siteDetails.basicInfo.viewOnGoogleMaps')}
                  </a>
                ) : (
                  <span style={{ color: '#666', fontStyle: 'italic' }}>{t('siteDetails.basicInfo.googleMapsUnavailable')}</span>
                )}
              </span>
              <span className="detail-value"></span>
            </div>
            )}
            <div className="detail-row">
              <span className="detail-label">{t('siteDetails.basicInfo.biddingRound')}</span>
              <span className="detail-value">{getSessionDate(site.biddingSession, auction)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">{t('siteDetails.basicInfo.siteNo')}</span>
              <span className="detail-value">{site.siteNo || t('common.labels.nA')}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">{t('siteDetails.basicInfo.layoutDetails')}</span>
              <span className="detail-value">{site.layoutDetails || site.layout || t('common.labels.nA')}</span>
            </div>
            {SHOW_ZONE && (
              <div className="detail-row">
                <span className="detail-label">{t('siteDetails.basicInfo.zone')}</span>
                <span className="detail-value">{isMissing(site.zone) ? t('common.labels.nA') : site.zone}</span>
              </div>
            )}
            {SHOW_SURVEY_NO && (
              <div className="detail-row">
                <span className="detail-label">{t('siteDetails.basicInfo.surveyNo')}</span>
                <span className="detail-value">{isMissing(site.surveyNo) ? t('common.labels.nA') : site.surveyNo}</span>
              </div>
            )}
            <div className="detail-row">
              <span className="detail-label">{t('siteDetails.basicInfo.ratePerSqM')}</span>
              <span className="detail-value">
                {(() => {
                  try {
                    if (!site.ratePerSqMtr || site.ratePerSqMtr === 'NA' || site.ratePerSqMtr.trim() === '') {
                      return t('common.labels.nA')
                    }
                    const rate = parseFloat(site.ratePerSqMtr)
                    if (isNaN(rate)) {
                      return t('common.labels.nA')
                    }
                    return `₹${rate.toLocaleString('en-IN')}`
                  } catch {
                    return t('common.labels.nA')
                  }
                })()}
              </span>
            </div>
          </div>

          {/* Dimensions Section */}
          <div className="detail-section">
            <h3 className="section-title">{t('siteDetails.dimensions.title')}</h3>
            <div className="detail-row">
              <span className="detail-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <span style={{ color: '#3F51B5' }}>
                  <AreaIcon size={22} />
                </span>
                {t('siteDetails.dimensions.totalArea')}
              </span>
              <span className="detail-value">{site.totalArea ? `${site.totalArea} sq.m` : t('common.labels.nA')}</span>
            </div>
            {SHOW_SITE_SHAPE && (
              <div className="detail-row">
                <span className="detail-label">{t('siteDetails.dimensions.siteShape')}</span>
                <span className="detail-value">{isMissing(site.siteSize) ? t('common.labels.nA') : site.siteSize}</span>
              </div>
            )}
            {SHOW_TYPE && (
              <div className="detail-row">
                <span className="detail-label">{t('siteDetails.dimensions.type')}</span>
                <span className="detail-value">{isMissing(site.type) ? t('common.labels.nA') : site.type}</span>
              </div>
            )}
            <div className="detail-row">
              <span className="detail-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <span style={{ color: '#3F51B5' }}>
                  <EWIcon size={22} />
                </span>
                {t('siteDetails.dimensions.eToW')}
              </span>
              <span className="detail-value">{site.eToW ? `${site.eToW} m` : t('common.labels.nA')}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <span style={{ color: '#3F51B5' }}>
                  <NSIcon size={22} />
                </span>
                {t('siteDetails.dimensions.nToS')}
              </span>
              <span className="detail-value">{site.nToS ? `${site.nToS} m` : t('common.labels.nA')}</span>
            </div>
          </div>

          {/* BDA Helpline */}
          <div className="detail-section">
            <div className="detail-row">
              <span className="detail-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                <PhoneIcon size={20} />
                {t('home.footer.cac')}
              </span>
              <span className="detail-value">
                <a href={bdaHelpline.tel} className="link-phone">
                  {bdaHelpline.display}
                </a>
              </span>
            </div>
          </div>

        </div>

        <div className="modal-footer-sticky">
          <a 
            href="https://kppp.karnataka.gov.in/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="btn-primary"
          >
            {t('common.buttons.goToPortal')}
          </a>
        </div>
      </div>
    </div>
  )
}

export default SiteDetailsModal

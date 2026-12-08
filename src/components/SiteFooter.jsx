import { useState, useEffect, useRef } from 'react'
import { useTranslation, Trans } from 'react-i18next'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import PhoneIcon from './icons/PhoneIcon'
import FooterAttribution from './FooterAttribution'
import { bdaHelpline } from '../config/contact'
// Footer styles (.home-footer, .footer-line-*, …) live in Home.css
import '../pages/Home.css'

/**
 * Fixed site footer with the disclaimer dialog.
 * Publishes its height as the --footer-height CSS variable so pages can pad their bottom.
 */
function SiteFooter() {
  const { t } = useTranslation()
  const [showDisclaimer, setShowDisclaimer] = useState(false)
  const footerRef = useRef(null)

  useEffect(() => {
    const updateFooterHeight = () => {
      if (footerRef.current) {
        document.documentElement.style.setProperty('--footer-height', `${footerRef.current.offsetHeight}px`)
      }
    }
    updateFooterHeight()
    // Re-measure whenever the footer itself changes size (font load, language switch, wrapping)
    const observer = new ResizeObserver(updateFooterHeight)
    if (footerRef.current) observer.observe(footerRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div ref={footerRef} className="home-footer">
        <div className="built-by">
          <div className="footer-line-1">
            <FooterAttribution />
          </div>
          <div className="footer-line-2">
            <button onClick={() => setShowDisclaimer(true)} className="footer-disclaimer-link">
              {t('home.footer.disclaimerLabel')}
            </button>
            <span className="footer-separator">|</span>
            <a href="https://www.bdakarnataka.gov.in/" target="_blank" rel="noopener noreferrer">
              {t('home.footer.bdaWebsite')}
            </a>
            <span className="footer-separator">|</span>
            <span className="footer-helpline">
              <PhoneIcon size={16} style={{ flexShrink: 0 }} />
              <span>{t('home.footer.cac')}: </span>
              <a href={bdaHelpline.tel}>{bdaHelpline.display}</a>
            </span>
          </div>
        </div>
      </div>

      <Dialog open={showDisclaimer} onOpenChange={setShowDisclaimer}>
        <DialogContent onClose={() => setShowDisclaimer(false)}>
          <DialogHeader>
            <DialogTitle>{t('home.footer.disclaimerLabel')}</DialogTitle>
          </DialogHeader>
          <p style={{ marginTop: '1rem', lineHeight: '1.6' }}>
            <Trans
              i18nKey="home.footer.disclaimer"
              components={{
                1: (
                  <a
                    href="http://bdakarnataka.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#3F51B5', textDecoration: 'underline', textUnderlineOffset: '0.25em' }}
                  />
                ),
              }}
            />
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default SiteFooter

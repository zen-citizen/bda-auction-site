import { Trans, useTranslation } from 'react-i18next'

/** Shared credit line for page footers: "Designed and Developed by Zen Citizen | Maintained by BDA | Share feedback" */
function FooterAttribution() {
  const { t } = useTranslation()
  return (
    <span className="footer-highlight footer-spotlight footer-attribution">
      <Trans
        i18nKey="common.footer.designedBy"
        components={{
          1: <a href="https://zencitizen.in/" target="_blank" rel="noopener noreferrer" />,
        }}
      />
      <span className="footer-spotlight-separator">|</span>{' '}
      <Trans
        i18nKey="common.footer.maintainedBy"
        components={{
          1: <a href="https://www.bdakarnataka.in/" target="_blank" rel="noopener noreferrer" />,
        }}
      />{' '}
      <span className="footer-spotlight-separator">|</span>{' '}
      <a href="https://zencitizen.in/contact-us/" target="_blank" rel="noopener noreferrer" style={{ whiteSpace: 'nowrap' }}>
        {t('common.footer.shareFeedback')}
      </a>
    </span>
  )
}

export default FooterAttribution

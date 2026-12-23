import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import SelectMarkerIcon from './icons/SelectMarkerIcon'
import WhereToBidIcon from './icons/WhereToBidIcon'
import DocumentsIcon from './icons/DocumentsIcon'
import MoneyIcon from './icons/MoneyIcon'
import './HowToBid.css'

const STEPS = [
  { key: 'choose', Icon: SelectMarkerIcon },
  { key: 'register', Icon: WhereToBidIcon },
  { key: 'interest', Icon: DocumentsIcon },
  { key: 'bid', Icon: MoneyIcon },
]

/**
 * Tells citizens they can bid without a broker, then shows the bidding process as four steps
 * and two outcomes. A plain-language version of the flowchart in BDA's "FAQ on Auction of
 * Sites"; amounts and deadlines match the Terms & Conditions page.
 */
function HowToBid() {
  const { t } = useTranslation()
  return (
    <section className="bid-yourself" aria-labelledby="bid-yourself-title">
      <h2 id="bid-yourself-title">{t('home.bidYourself.title')}</h2>
      <p className="bid-yourself-text">{t('home.bidYourself.text')}</p>

      <div className="how-to-bid">
        <div className="how-to-bid-header">
          <h3>{t('home.howToBid.title')}</h3>
          <Link to="/info">{t('home.howToBid.details')}</Link>
        </div>

        <ol className="bid-steps">
          {STEPS.map(({ key, Icon }, i) => (
            <li key={key} className="bid-step">
              <div className="bid-step-marker" aria-hidden="true">
                <span className="bid-step-number">{i + 1}</span>
                <Icon size={24} />
              </div>
              <div>
                <h4>{t(`home.howToBid.steps.${key}.title`)}</h4>
                <p>{t(`home.howToBid.steps.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="bid-outcomes">
          <div className="bid-outcome">
            <h4>{t('home.howToBid.won.title')}</h4>
            <ol className="bid-payments">
              {['first', 'balance', 'register'].map((key) => (
                <li key={key}>
                  <strong>{t(`home.howToBid.won.${key}.what`)}</strong>
                  <span>{t(`home.howToBid.won.${key}.when`)}</span>
                </li>
              ))}
            </ol>
            <p className="bid-outcome-note">{t('home.howToBid.won.note')}</p>
          </div>
          <div className="bid-outcome">
            <h4>{t('home.howToBid.lost.title')}</h4>
            <p>{t('home.howToBid.lost.text')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default HowToBid

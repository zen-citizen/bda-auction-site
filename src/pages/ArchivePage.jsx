import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import archive from '../data/archive.json'
import ExternalLinkIcon from '../components/icons/ExternalLinkIcon'
import SiteFooter from '../components/SiteFooter'
import './ArchivePage.css'

// archive.json: [{ date: 'YYYY-MM-DD', number: string|null, documents: [{ file, type, url }] }]
// To change where PDFs live, only the `url` fields in archive.json need to change.

function groupByYear(auctions) {
  const byYear = {}
  for (const a of auctions) (byYear[a.date.slice(0, 4)] ||= []).push(a)
  return Object.entries(byYear)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, items]) => ({ year, items: items.sort((a, b) => b.date.localeCompare(a.date)) }))
}

function ArchivePage() {
  const { t, i18n } = useTranslation()
  const groups = useMemo(() => groupByYear(archive), [])
  const [open, setOpen] = useState(() => new Set(groups.length ? [groups[0].year] : []))

  const locale = i18n.language === 'kn' ? 'kn-IN' : 'en-IN'
  const formatDate = (iso) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
    })

  const toggle = (year) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(year) ? next.delete(year) : next.add(year)
      return next
    })

  // "Notification", or "Corrigendum 1", "Corrigendum 2" when an auction has several of a type
  const labelsFor = (docs) =>
    docs.map((d) => {
      const base = t(`archive.docTypes.${d.type}`)
      const same = docs.filter((x) => x.type === d.type)
      return same.length > 1 ? `${base} ${same.indexOf(d) + 1}` : base
    })

  return (
    <div className="archive-page">
      <h1>{t('archive.title')}</h1>
      <p className="archive-intro">{t('archive.intro')}</p>

      {groups.map(({ year, items }) => {
        const isOpen = open.has(year)
        return (
          <section key={year} className="archive-year">
            <h2>
              <button
                type="button"
                className="archive-year-toggle"
                aria-expanded={isOpen}
                aria-controls={`archive-${year}`}
                onClick={() => toggle(year)}
              >
                <span>{year}</span>
                <span className="archive-year-count">{t('archive.count', { count: items.length })}</span>
                <svg className={`archive-chevron ${isOpen ? 'open' : ''}`} width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            </h2>
            {isOpen && (
              <ul id={`archive-${year}`} className="archive-list">
                {items.map((a) => {
                  const labels = labelsFor(a.documents)
                  return (
                    <li key={a.date} className="archive-item">
                      <div className="archive-item-head">
                        <span className="archive-date">{formatDate(a.date)}</span>
                        <span className={`archive-number ${a.number ? '' : 'archive-number-missing'}`}>
                          {a.number || t('archive.numberUnavailable')}
                        </span>
                      </div>
                      <div className="archive-docs">
                        {a.documents.map((d, i) => (
                          <a
                            key={d.file}
                            href={d.url || undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="archive-doc"
                            aria-disabled={!d.url}
                          >
                            <span>{labels[i]}</span>
                            <ExternalLinkIcon size={14} />
                          </a>
                        ))}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )
      })}

      <SiteFooter />
    </div>
  )
}

export default ArchivePage

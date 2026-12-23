import { STATES } from './data/rules'

export function Chip({ tone = 'grey', children }) {
  return <span className={`sp-chip sp-chip-${tone}`}>{children}</span>
}

const STATE_TONES = { draft: 'grey', ready: 'green', submitted: 'amber', sentBack: 'red', live: 'green', replaced: 'grey' }
export const StateChip = ({ state }) => <Chip tone={STATE_TONES[state]}>{STATES[state]}</Chip>

/** Label, hint, input and error, tied together for screen readers. `children` gets the input's props. */
export function Field({ id, label, hint, error, children }) {
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={`sp-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': described, 'aria-invalid': error ? true : undefined })}
      {hint && <span id={`${id}-hint`} className="sp-hint">{hint}</span>}
      {error && <span id={`${id}-error`} className="sp-error">{error}</span>}
    </div>
  )
}

export function Changes({ changes, limit = 100, past = false }) {
  if (!changes.length) return <p className="sp-muted">No changes from the live version.</p>
  return (
    <div className="sp-scroll">
      <table className="sp-table">
        <thead><tr><th>Where</th><th>What</th><th>{past ? 'Old value' : 'Now live'}</th><th>{past ? 'New value' : 'New'}</th></tr></thead>
        <tbody>
          {changes.slice(0, limit).map((c, i) => (
            <tr key={i}>
              <td>{c.item}</td><td>{c.field}</td>
              <td className="sp-old">{c.from}</td><td className="sp-new">{c.to}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {changes.length > limit && <p className="sp-muted">And {changes.length - limit} more.</p>}
    </div>
  )
}

/** Save text as a file on the person's computer. */
export function download(name, rows) {
  // A leading = + - @ would run as a formula in Excel, so it is quoted as text
  const cell = (v) => {
    const s = String(v ?? '')
    const safe = /^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s
    return `"${safe.replace(/"/g, '""')}"`
  }
  const csv = `\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

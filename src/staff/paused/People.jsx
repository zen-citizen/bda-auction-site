import { useState } from 'react'
import { useStore } from '../store'
import { ROLES } from '../data/rules'
import { Chip, Field } from '../parts'

const BLANK = { name: '', designation: '', email: '', role: 'editor' }

export default function People() {
  const { db, me, savePerson, setToast } = useStore()
  const [draft, setDraft] = useState(null)
  const [tried, setTried] = useState(false)
  const emailOk = draft && /^\S+@\S+\.\S+$/.test(draft.email)
  const taken = draft && db.people.some((p) => p.email.toLowerCase() === draft.email.trim().toLowerCase())

  const add = (e) => {
    e.preventDefault()
    if (!draft.name.trim() || !emailOk || taken) return setTried(true)
    savePerson({ ...draft, name: draft.name.trim(), email: draft.email.trim() }, `Added a person as ${ROLES[draft.role].label}`)
    setToast(`${draft.name.trim()} added.`)
    setDraft(null)
    setTried(false)
  }
  const text = (key, label, error, type = 'text') => (
    <Field id={key} label={label} error={tried ? error : ''}>
      {(p) => <input type={type} {...p} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />}
    </Field>
  )

  return (
    <>
      <div className="sp-title">
        <div><h1>People</h1><p>Each person has their own login, so the history shows who did what.</p></div>
        {!draft && <button type="button" className="sp-btn sp-btn-main" onClick={() => setDraft(BLANK)}>Add person</button>}
      </div>

      {draft && (
        <form className="sp-card" onSubmit={add} noValidate>
          <h2>Add person</h2>
          <div className="sp-grid">
            {text('name', 'Name', !draft.name.trim() && 'Enter their name.')}
            {text('designation', 'Designation or section')}
            {text('email', 'Email', taken ? 'Someone already uses this email.' : !emailOk && 'Enter a full email address.', 'email')}
            <Field id="role" label="Role" hint={ROLES[draft.role].can}>
              {(p) => (
                <select {...p} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })}>
                  {Object.entries(ROLES).map(([key, r]) => <option key={key} value={key}>{r.label}</option>)}
                </select>
              )}
            </Field>
          </div>
          <div className="sp-buttons">
            <button className="sp-btn sp-btn-main">Add</button>
            <button type="button" className="sp-btn" onClick={() => { setDraft(null); setTried(false) }}>Cancel</button>
          </div>
        </form>
      )}

      <ul className="sp-rows">
        {db.people.map((p) => (
          <li key={p.id} className="sp-row">
            <div>
              <h3>{p.name} {!p.active && <Chip>Deactivated</Chip>}</h3>
              <p>{[p.designation, p.email].filter(Boolean).join(' · ')}</p>
            </div>
            <select
              aria-label={`Role of ${p.name}`} value={p.role} disabled={p.id === me.id || !p.active}
              onChange={(e) => savePerson({ ...p, role: e.target.value }, `Changed role from ${ROLES[p.role].label} to ${ROLES[e.target.value].label}`)}
            >
              {Object.entries(ROLES).map(([key, r]) => <option key={key} value={key}>{r.label}</option>)}
            </select>
            <button
              type="button" className="sp-btn" disabled={p.id === me.id}
              onClick={() => savePerson({ ...p, active: !p.active }, p.active ? 'Deactivated a person' : 'Reactivated a person')}
            >
              {p.active ? 'Deactivate' : 'Reactivate'}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

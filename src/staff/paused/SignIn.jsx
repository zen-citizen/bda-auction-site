import { useStore } from '../store'
import { ROLES } from '../data/rules'

export default function SignIn() {
  const { db, signIn } = useStore()
  return (
    <main className="sp-signin">
      <img src="/bda_logo.png" width="64" height="64" alt="" />
      <h1>BDA eAuction staff portal</h1>
      <p>Choose who to sign in as. The real portal will ask each person for their own login.</p>
      <ul>
        {db.people.filter((p) => p.active).map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => signIn(p.id)}>
              <strong>{p.name}</strong>
              <span>{ROLES[p.role].label} · {p.designation}</span>
              <small>{ROLES[p.role].can}</small>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}

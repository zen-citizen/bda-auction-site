/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { PEOPLE, seed, emptyData } from './data/sample'
import { checkAuction, compareAuctions, shortNumber } from './data/rules'

// Sign-in is paused, so everything is done as this one person (see paused/README.md)
const ME = PEOPLE.find((p) => p.role === 'editor')

/**
 * Stands in for the backend. Everything lives in this browser's storage; each action below
 * matches one API call in the backend spec and applies the same permission rules.
 */
const KEY = 'bda-staff-demo-v2'
const Store = createContext(null)
export const useStore = () => useContext(Store)

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? seed()
  } catch {
    return seed()
  }
}

export const liveVersion = (a) => a.versions.find((v) => v.state === 'live') ?? null
/** The version being worked on: anything not yet published. */
export const workingVersion = (a) => a.versions.find((v) => ['draft', 'ready', 'sentBack', 'submitted'].includes(v.state)) ?? null
export const isEditable = (v) => ['draft', 'ready', 'sentBack'].includes(v?.state)
export const canEdit = (me) => me?.role === 'editor' || me?.role === 'approver'

const uid = () => Math.random().toString(36).slice(2, 10)

export function StoreProvider({ children }) {
  const [db, setDb] = useState(load)
  const [toast, setToast] = useState('')

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(db)) }, [db])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  const value = useMemo(() => {
    const me = ME
    const get = (id) => db.auctions.find((a) => a.id === id) ?? null
    const entry = (action, extra) => ({ id: uid(), at: new Date().toISOString(), who: me?.id, action, changes: [], ...extra })
    const forAuction = (a, v) => ({ auctionId: a.id, v: v.v, number: shortNumber(v.data) })

    // Replace an auction's versions and add one history entry, together
    const commit = (auction, versions, logEntry) =>
      setDb((d) => ({
        ...d,
        auctions: d.auctions.map((a) => (a.id === auction.id ? { ...a, versions } : a)),
        log: logEntry ? [logEntry, ...d.log] : d.log,
      }))
    const swap = (auction, v, patch) => auction.versions.map((x) => (x.v === v.v ? { ...x, ...patch } : x))

    return {
      db, me, toast, setToast, get,
      person: (id) => db.people.find((p) => p.id === id)?.name ?? 'Unknown',
      reset: () => { setDb(seed()); setToast('Demo data reset.') },

      problems(auction) {
        const v = workingVersion(auction)
        return checkAuction(v.data, {
          kind: auction.kind,
          isCorrigendum: v.v > 1,
          reason: v.reason,
          takenNumbers: db.auctions.filter((a) => a.id !== auction.id).flatMap((a) => a.versions.map((x) => shortNumber(x.data))),
        })
      },

      create(kind) {
        const id = uid()
        setDb((d) => ({
          ...d,
          auctions: [...d.auctions, { id, kind, versions: [{ v: 1, state: 'draft', data: emptyData(), reason: '', startedBy: me.id }] }],
        }))
        return id
      },

      // Functional update, so quick successive edits never overwrite each other.
      // Editing a ready auction makes it a draft again, because it needs checking again.
      saveDraft(id, patch, versionPatch = {}) {
        setDb((d) => ({
          ...d,
          auctions: d.auctions.map((a) => (a.id !== id ? a : {
            ...a,
            versions: a.versions.map((v) => (isEditable(v) ? { ...v, state: v.state === 'ready' ? 'draft' : v.state, ...versionPatch, data: { ...v.data, ...patch } } : v)),
          })),
        }))
      },

      record(auction, action, detail) {
        const v = workingVersion(auction)
        setDb((d) => ({ ...d, log: [entry(action, { ...forAuction(auction, v), detail }), ...d.log] }))
      },

      discard(auction) {
        const v = workingVersion(auction)
        const versions = auction.versions.filter((x) => x !== v)
        setDb((d) => ({
          ...d,
          auctions: versions.length
            ? d.auctions.map((a) => (a.id === auction.id ? { ...a, versions } : a))
            : d.auctions.filter((a) => a.id !== auction.id),
          log: [entry('Discarded a draft', forAuction(auction, v)), ...d.log],
        }))
        setToast('Draft discarded.')
      },

      startCorrigendum(auction) {
        const live = liveVersion(auction)
        const v = {
          v: Math.max(...auction.versions.map((x) => x.v)) + 1,
          state: 'draft', reason: '', reasonDetail: '', startedBy: me.id,
          data: { ...live.data, documents: live.data.documents.map((x) => ({ ...x, isNew: false })) },
        }
        commit(auction, [...auction.versions, v], entry('Started a corrigendum', forAuction(auction, v)))
      },

      markReady(auction) {
        const v = workingVersion(auction)
        commit(auction, swap(auction, v, { state: 'ready' }), entry('Marked as ready', forAuction(auction, v)))
        setToast(`${shortNumber(v.data)} is ready. Nothing has been published.`)
      },

      submit(auction) {
        const v = workingVersion(auction)
        commit(
          auction,
          swap(auction, v, { state: 'submitted', submittedBy: me.id, submittedAt: new Date().toISOString(), comment: '' }),
          entry('Submitted for approval', { ...forAuction(auction, v), detail: v.reason }),
        )
        setToast('Submitted. Approvers will be told by email.')
      },

      approve(auction) {
        const v = workingVersion(auction)
        if (me.role !== 'approver' || v.submittedBy === me.id) return
        const live = liveVersion(auction)
        const versions = auction.versions.map((x) => {
          if (x.v === v.v) return { ...x, state: 'live', approvedBy: me.id, approvedAt: new Date().toISOString() }
          return x.state === 'live' ? { ...x, state: 'replaced' } : x
        })
        commit(auction, versions, entry('Approved and published', {
          ...forAuction(auction, v),
          detail: [v.reason, v.reasonDetail].filter(Boolean).join('. '),
          submittedBy: v.submittedBy,
          changes: live ? compareAuctions(live.data, v.data) : [],
        }))
        setToast('Approved. The change will be on the website within 5 minutes.')
      },

      sendBack(auction, comment) {
        const v = workingVersion(auction)
        if (me.role !== 'approver' || v.submittedBy === me.id) return
        commit(auction, swap(auction, v, { state: 'sentBack', comment, sentBackBy: me.id }), entry('Sent back', { ...forAuction(auction, v), detail: comment }))
        setToast('Sent back with your comment.')
      },

      // Puts an earlier version back as a new one, so history only ever grows
      restore(auction, old) {
        if (me.role !== 'admin') return
        const live = liveVersion(auction)
        const v = { ...old, v: Math.max(...auction.versions.map((x) => x.v)) + 1, state: 'live', submittedBy: me.id, approvedBy: me.id, approvedAt: new Date().toISOString() }
        commit(
          auction,
          [...auction.versions.map((x) => (x.state === 'live' ? { ...x, state: 'replaced' } : x)), v],
          entry(`Put back version ${old.v}`, { ...forAuction(auction, v), changes: compareAuctions(live.data, old.data) }),
        )
        setToast(`Version ${old.v} is live again.`)
      },

      savePerson(person, action) {
        setDb((d) => ({
          ...d,
          people: d.people.some((p) => p.id === person.id)
            ? d.people.map((p) => (p.id === person.id ? person : p))
            : [...d.people, { ...person, id: uid(), active: true }],
          log: [entry(action, { number: person.name }), ...d.log],
        }))
      },
    }
  }, [db, toast])

  return <Store.Provider value={value}>{children}</Store.Provider>
}

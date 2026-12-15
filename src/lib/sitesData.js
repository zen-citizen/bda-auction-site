import sitesData from '../data/sites.json'

const EMPTY = { sites: [], layouts: [], siteSizes: [], types: [], stats: { total: 0, withCoordinates: 0 } }

/** Generated site data for one auction (see scripts/processData.js). */
export function getSitesData(auctionId) {
  return sitesData[auctionId] ?? EMPTY
}

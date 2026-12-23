import { useState, useMemo, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronUp } from 'lucide-react'
import MapView from '../components/MapView'
import SiteFilters from '../components/SiteFilters'
import SiteList from '../components/SiteList'
import SiteDetailsModal from '../components/SiteDetailsModal'
import SelectMarkerIcon from '../components/icons/SelectMarkerIcon'
import { getSitesData } from '../lib/sitesData'
import {
  auctions,
  getAuction,
  getAuctionStatus,
  getCurrentAuctions,
  sortAuctions,
  getRoundShortRange,
  boundariesUrl,
} from '../config/auctions'
import { normalizeLayoutName, isMissing } from '../lib/utils'
import './MapPage.css'
import InfoTooltip from '../components/InfoTooltip'

const EMPTY_FILTERS = { search: '', zone: '', layout: '', siteSize: '', biddingSession: '' }

function MapPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  // Selected auction lives in the URL (?auction=<id>) so it can be linked and shared.
  // Without one, show the auction that matters most right now.
  const auction = getAuction(searchParams.get('auction')) ?? getCurrentAuctions()[0]
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [selectedSite, setSelectedSite] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [filtersExpanded, setFiltersExpanded] = useState(false)
  const [mapViewMode, setMapViewMode] = useState('satellite')
  const [mapState, setMapState] = useState('default') // 'default' | 'expanded' | 'collapsed'
  const [isDragging, setIsDragging] = useState(false)
  const [dragStartY, setDragStartY] = useState(0)
  const [dragCurrentY, setDragCurrentY] = useState(0)
  const dragStartStateRef = useRef('default') // Track state when drag begins

  const { sites } = getSitesData(auction.id)

  const auctionOptions = useMemo(
    () =>
      sortAuctions(auctions).map((a) => ({
        value: a.id,
        label: t('mapPage.auctionSelect.option', {
          number: a.number,
          status: t(`home.auction.status.${getAuctionStatus(a)}`),
        }),
      })),
    [t]
  )

  const handleAuctionChange = (id) => {
    setSearchParams({ auction: id }, { replace: true })
    setFilters(EMPTY_FILTERS)
    setSelectedSite(null)
    setShowModal(false)
  }

  // Extract unique normalized layout names from Layout Details (first part before comma)
  const normalizedLayouts = useMemo(() => {
    const normalized = new Set()
    sites.forEach(site => {
      // Extract first part of layoutDetails before comma
      const firstPart = site.layoutDetails?.split(',')[0].trim() || ''
      const base = normalizeLayoutName(firstPart)
      if (base) normalized.add(base)
    })
    return Array.from(normalized).sort()
  }, [sites])

  // Empty when the auction's data has no zones, which disables the zone filter
  const zones = useMemo(
    () => Array.from(new Set(sites.map((site) => site.zone).filter((zone) => !isMissing(zone)))).sort(),
    [sites]
  )

  const biddingSessions = useMemo(
    () =>
      auction.rounds.map((round, i) => ({
        value: String(i + 1),
        label: `${t('home.timeline.roundLabel', { round: i + 1, sites: round.sitesRange })}: ${getRoundShortRange(round)}`,
      })),
    [t, auction]
  )

  const filteredAndSortedSites = useMemo(() => {
    let filtered = [...sites]

    // Apply search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      filtered = filtered.filter(site =>
        site.siteNo.toLowerCase().includes(searchLower) ||
        site.layout.toLowerCase().includes(searchLower) ||
        (site.layoutDetails && site.layoutDetails.toLowerCase().includes(searchLower))
      )
    }

    // Apply zone filter
    if (filters.zone) {
      filtered = filtered.filter(site => site.zone === filters.zone)
    }

    // Apply layout filter using normalized names from Layout Details (first part)
    if (filters.layout) {
      filtered = filtered.filter(site => {
        const firstPart = site.layoutDetails?.split(',')[0].trim() || ''
        return normalizeLayoutName(firstPart) === filters.layout
      })
    }

    // Apply site size filter (using size classification from CSV)
    if (filters.siteSize) {
      filtered = filtered.filter(site => {
        return site.sizeClassification === filters.siteSize
      })
    }

    // Apply bidding session filter
    if (filters.biddingSession) {
      filtered = filtered.filter(site => site.biddingSession.toString() === filters.biddingSession)
    }

    // Default sorting by serial number
    filtered.sort((a, b) => a.slNo - b.slNo)

    return filtered
  }, [sites, filters])

  // Calculate visible sites count (sites with coordinates that pass filters)
  const visibleSitesCount = useMemo(() => {
    return filteredAndSortedSites.filter(site => site.hasCoordinates).length
  }, [filteredAndSortedSites])

  const totalSites = sites.length
  // Sites that pass the filters but have no map location yet (listed, not pinned)
  const pendingLocationCount = filteredAndSortedSites.length - visibleSitesCount

  // Detect mobile screen size and set default collapsed state
  useEffect(() => {
    const checkMobile = () => {
      if (window.innerWidth <= 768) {
        setFiltersExpanded(false)
      } else {
        setFiltersExpanded(true)
      }
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (filters.search) count++
    if (filters.zone) count++
    if (filters.layout) count++
    if (filters.siteSize) count++
    if (filters.biddingSession) count++
    return count
  }, [filters])

  const toggleFilters = () => {
    setFiltersExpanded(!filtersExpanded)
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const handleSearchChange = (value) => {
    setFilters(prev => ({ ...prev, search: value }))
  }

  const handleSiteSelect = (site) => {
    setSelectedSite(site)
    setShowModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setSelectedSite(null)
  }

  // Drag handle handlers for mobile map expansion
  const handleDragStart = (e) => {
    if (window.innerWidth > 768) return // Only on mobile
    const touch = e.touches ? e.touches[0] : e
    dragStartStateRef.current = mapState // Capture current state when drag begins
    setIsDragging(true)
    setDragStartY(touch.clientY)
    setDragCurrentY(touch.clientY)
    // Note: preventDefault not needed here - CSS touch-action: none handles it
  }

  // Prevent scrolling during drag and add global listeners
  useEffect(() => {
    if (isDragging) {
      document.body.style.overflow = 'hidden'
      document.body.style.touchAction = 'none'
      
      const handleGlobalTouchMove = (e) => {
        if (window.innerWidth > 768) return
        const touch = e.touches ? e.touches[0] : e
        setDragCurrentY(touch.clientY)
        e.preventDefault()
        e.stopPropagation()
      }
      
      const handleGlobalTouchEnd = (e) => {
        if (window.innerWidth > 768) return
        
        const dragDistance = dragStartY - dragCurrentY
        const absDistance = Math.abs(dragDistance)
        const minDragDistance = 30 // Minimum to trigger any change
        const halfwayThreshold = window.innerHeight * 0.5 // 50% of viewport height
        
        if (absDistance < minDragDistance) {
          // Not enough movement, stay in current state
          setIsDragging(false)
          setDragStartY(0)
          setDragCurrentY(0)
          return
        }

        const dragStartState = dragStartStateRef.current

        if (dragStartState === 'default') {
          // From default: down = expanded, up = collapsed
          if (dragDistance > 0) {
            setMapState('expanded')  // Dragged down → map expands
          } else {
            setMapState('collapsed')  // Dragged up → map collapses
          }
        } else if (dragStartState === 'expanded') {
          // From expanded: up a little = default, up more = collapsed
          if (dragDistance < 0) {  // Dragged up
            if (absDistance < halfwayThreshold) {
              setMapState('default')
            } else {
              setMapState('collapsed')
            }
          }
          // Dragging down from expanded does nothing (already at top)
        } else if (dragStartState === 'collapsed') {
          // From collapsed: down a little = default, down more = expanded
          if (dragDistance > 0) {  // Dragged down
            if (absDistance < halfwayThreshold) {
              setMapState('default')
            } else {
              setMapState('expanded')
            }
          }
          // Dragging up from collapsed does nothing (already at bottom)
        }
        
        setIsDragging(false)
        setDragStartY(0)
        setDragCurrentY(0)
        
        if (e) {
          e.preventDefault()
          e.stopPropagation()
        }
      }
      
      document.addEventListener('touchmove', handleGlobalTouchMove, { passive: false })
      document.addEventListener('touchend', handleGlobalTouchEnd, { passive: false })
      
      return () => {
        document.body.style.overflow = ''
        document.body.style.touchAction = ''
        document.removeEventListener('touchmove', handleGlobalTouchMove)
        document.removeEventListener('touchend', handleGlobalTouchEnd)
      }
    }
  }, [isDragging, dragStartY, dragCurrentY])

  return (
    <div className="map-page">
      <div className="map-page-filters">
        <button
          className="filters-toggle-mobile"
          onClick={toggleFilters}
          aria-expanded={filtersExpanded}
          aria-label={t('mapPage.filters.toggle')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
            <span className="filters-toggle-label">
              {t('mapPage.filters.label')}
              {activeFiltersCount > 0 && (
                <span className="filters-count-badge">{activeFiltersCount}</span>
              )}
            </span>
            <span className="filters-separator-mobile"></span>
            <span className="filters-site-count-mobile">
              {t('mapPage.mapView.showingSites')} {visibleSitesCount} {t('mapPage.mapView.ofSites')} {totalSites} {t('mapPage.mapView.sites')}
            </span>
          </div>
          {filtersExpanded ? (
            <ChevronUp className="filters-toggle-icon" size={20} />
          ) : (
            <ChevronDown className="filters-toggle-icon" size={20} />
          )}
        </button>
        <div className={`filters-content ${filtersExpanded ? 'expanded' : 'collapsed'}`}>
          <SiteFilters
            auctionOptions={auctionOptions}
            auctionId={auction.id}
            auctionNumber={auction.number}
            onAuctionChange={handleAuctionChange}
            zones={zones}
            layouts={normalizedLayouts}
            biddingSessions={biddingSessions}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSearchChange={handleSearchChange}
          />
        </div>
      </div>

      <div className={`map-page-content ${mapState === 'expanded' ? 'map-expanded' : mapState === 'collapsed' ? 'map-collapsed' : ''}`}>
        {/* Desktop sidebar - unchanged */}
        <div className="map-page-sidebar">
          <SiteList
            sites={filteredAndSortedSites}
            auction={auction}
            selectedSite={selectedSite}
            onSiteSelect={handleSiteSelect}
            mapViewMode={mapViewMode}
            setMapViewMode={setMapViewMode}
          />
        </div>

        {/* Desktop map - unchanged */}
        <div className={`map-page-map ${mapState === 'expanded' ? 'expanded' : ''}`}>
          <div className="map-page-header">
            <div className="map-view-toggle" role="group" aria-label="Map view mode">
              <button
                type="button"
                className={`map-view-toggle-button ${mapViewMode === 'street' ? 'active' : ''}`}
                onClick={() => setMapViewMode('street')}
                aria-pressed={mapViewMode === 'street'}
              >
                {t('mapPage.mapView.map')}
              </button>
              <button
                type="button"
                className={`map-view-toggle-button ${mapViewMode === 'satellite' ? 'active' : ''}`}
                onClick={() => setMapViewMode('satellite')}
                aria-pressed={mapViewMode === 'satellite'}
              >
                {t('mapPage.mapView.satellite')}
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.125rem', margin: 0 }}>
              <p style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <span style={{ color: '#3F51B5', display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                  <SelectMarkerIcon size={20} />
                </span>
                <span>{t('mapPage.mapView.selectSite')}</span>
              </p>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#666', paddingLeft: 'calc(20px + 0.5rem)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                {t('mapPage.mapView.zoomForBoundaries')}
                <InfoTooltip text={t('mapPage.mapView.boundaryNote')} />
              </p>
            </div>
            <div className="map-page-header-count">
              <span>{t('mapPage.mapView.showingSites')} {visibleSitesCount} {t('mapPage.mapView.ofSites')} {totalSites} {t('mapPage.mapView.sites')}</span>
              {pendingLocationCount > 0 && (
                <span className="map-page-header-pending">
                  {t('mapPage.mapView.locationPending', { count: pendingLocationCount })}
                </span>
              )}
            </div>
          </div>
          <MapView
            sites={filteredAndSortedSites}
            selectedSite={selectedSite}
            onSiteSelect={handleSiteSelect}
            filters={filters}
            boundariesUrl={boundariesUrl(auction)}
            mapViewMode={mapViewMode}
            mapExpanded={window.innerWidth <= 768 ? mapState === 'expanded' : false}
          />
        </div>

        {/* Mobile-only: Site cards on top (row 1) */}
        <div className={`map-page-sidebar-mobile ${mapState === 'expanded' ? 'minimized' : ''} ${mapState === 'collapsed' ? 'collapsed' : ''}`}>
          {mapState !== 'expanded' && (
            <SiteList
              sites={filteredAndSortedSites}
              auction={auction}
              selectedSite={selectedSite}
              onSiteSelect={handleSiteSelect}
              mapViewMode={mapViewMode}
              setMapViewMode={setMapViewMode}
            />
          )}
        </div>

        {/* Mobile-only: Drag handle (row 2) */}
        <div 
          className={`map-drag-handle ${isDragging ? 'dragging' : ''}`}
          onTouchStart={handleDragStart}
          onMouseDown={handleDragStart}
        >
          <div className="drag-handle-indicator"></div>
        </div>

        {/* Mobile-only: Map at bottom (row 3) - duplicate for mobile layout */}
        <div className={`map-page-map-mobile ${mapState === 'expanded' ? 'expanded' : mapState === 'collapsed' ? 'collapsed' : ''}`}>
          <MapView
            sites={filteredAndSortedSites}
            selectedSite={selectedSite}
            onSiteSelect={handleSiteSelect}
            filters={filters}
            boundariesUrl={boundariesUrl(auction)}
            mapViewMode={mapViewMode}
            mapExpanded={mapState === 'expanded'}
          />
        </div>
      </div>

      {typeof document !== 'undefined' && document.body && createPortal(
        showModal ? (
          <SiteDetailsModal
            site={selectedSite}
            auction={auction}
            onClose={handleCloseModal}
          />
        ) : null,
        document.body
      )}
    </div>
  )
}

export default MapPage

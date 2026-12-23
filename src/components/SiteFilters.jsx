import { useTranslation } from 'react-i18next'
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import SearchIcon from './icons/SearchIcon'
import { toTitleCase } from '../lib/utils'

function SiteFilters({ auctionOptions, auctionId, auctionNumber, onAuctionChange, zones, layouts, biddingSessions, filters, onFilterChange, onSearchChange }) {
  const { t } = useTranslation()
  const hasZones = zones.length > 0
  
  return (
    <Card className="border-0 shadow-none rounded-none">
      <CardContent className="pt-3 pb-4 px-6">
        {/* The auction and search share the top row; the filters always stay together on the row below */}
        <div className={`grid grid-cols-1 ${hasZones ? 'sm:grid-cols-2 md:grid-cols-4' : 'sm:grid-cols-3'} gap-4 items-end`}>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="auction">{t('mapPage.auctionSelect.label')}</Label>
            {auctionOptions.length > 1 ? (
              <Select
                id="auction"
                value={auctionId}
                onChange={(e) => onAuctionChange(e.target.value)}
                className="h-9 py-1.5 font-semibold"
              >
                {auctionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            ) : (
              <p id="auction" className="h-9 flex items-center font-semibold text-[#3F51B5] m-0">
                {auctionNumber}
              </p>
            )}
          </div>

          <div className={`min-w-0 space-y-2 ${hasZones ? 'md:col-span-3' : 'sm:col-span-2'}`}>
            <Label htmlFor="search">{t('siteFilters.search.label')}</Label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '0.5rem', top: '50%', transform: 'translateY(-50%)', color: '#3F51B5', pointerEvents: 'none', zIndex: 1 }}>
                <SearchIcon size={24} />
              </span>
              <Input
                id="search"
                type="text"
                placeholder={t('siteFilters.search.placeholder')}
                value={filters.search}
                onChange={(e) => onSearchChange(e.target.value)}
                className="h-9 py-1.5"
                style={{ paddingLeft: '2.5rem' }}
                autoComplete="off"
              />
            </div>
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="biddingSession">{t('siteFilters.biddingRounds.label')}</Label>
            <Select
              id="biddingSession"
              value={filters.biddingSession}
              onChange={(e) => onFilterChange('biddingSession', e.target.value)}
              className="h-9 py-1.5"
            >
              <option value="">{t('siteFilters.biddingRounds.allRounds')}</option>
              {biddingSessions.map(session => (
                <option key={session.value} value={session.value}>
                  {session.label}
                </option>
              ))}
            </Select>
          </div>
          
          {hasZones && (
            <div className="min-w-0 space-y-2">
              <Label htmlFor="zone">{t('siteFilters.zone.label')}</Label>
              <Select
                id="zone"
                value={filters.zone}
                onChange={(e) => onFilterChange('zone', e.target.value)}
                className="h-9 py-1.5"
              >
                <option value="">{t('siteFilters.zone.allZones')}</option>
                {zones.map(zone => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="min-w-0 space-y-2">
            <Label htmlFor="layout">{t('siteFilters.layout.label')}</Label>
            <Select
              id="layout"
              value={filters.layout}
              onChange={(e) => onFilterChange('layout', e.target.value)}
              className="h-9 py-1.5"
            >
              <option value="">{t('siteFilters.layout.allLayouts')}</option>
              {layouts.map(layout => (
                <option key={layout} value={layout}>
                  {toTitleCase(layout)}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0 space-y-2">
            <Label htmlFor="siteSize">{t('siteFilters.siteSize.label')}</Label>
            <Select
              id="siteSize"
              value={filters.siteSize}
              onChange={(e) => onFilterChange('siteSize', e.target.value)}
              className="h-9 py-1.5"
            >
              <option value="">{t('siteFilters.siteSize.allSizes')}</option>
              <option value="Upto 54 sq.m">{t('siteFilters.siteSize.upto54')}</option>
              <option value="54-108 sq.m">{t('siteFilters.siteSize.54to108')}</option>
              <option value="108-216 sq.m">{t('siteFilters.siteSize.108to216')}</option>
              <option value="> 216 sq.m">{t('siteFilters.siteSize.above216')}</option>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default SiteFilters

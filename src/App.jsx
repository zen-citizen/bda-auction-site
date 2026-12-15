import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'
import Home from './pages/Home'
import MapPage from './pages/MapPage'
import InfoPage from './pages/InfoPage'
import ArchivePage from './pages/ArchivePage'
import TermsAndConditionsPage from './pages/TermsAndConditionsPage'
import LanguageToggle from './components/LanguageToggle'
import { Button } from "@/components/ui/button"

const GA_MEASUREMENT_ID = 'G-PEWNHYF918'

function GoogleAnalyticsPageView() {
  const location = useLocation()
  useEffect(() => {
    if (typeof window.gtag === 'function') {
      window.gtag('config', GA_MEASUREMENT_ID, {
        page_path: location.pathname + location.search,
      })
    }
  }, [location.pathname, location.search])
  return null
}

function Navigation() {
  const location = useLocation()
  const { t } = useTranslation()
  
  return (
    <nav className="border-b border-[#e5e7eb]">
      <div className="container mx-auto px-3 sm:px-4 py-2 sm:py-2.5 nav-container">
        {/* Brand */}
        <Link to="/" className="nav-brand font-semibold text-[#333] hover:opacity-90 whitespace-nowrap flex-shrink-0 flex items-center gap-x-1.5 sm:gap-x-2">
          <img src="/bda_logo.png" width="48" height="48" className="w-9 h-9 sm:w-12 sm:h-12" alt="" />
          <span className="nav-brand-text text-[#1f2937] font-bold tracking-tight text-[0.95rem] sm:text-xl">{t('common.nav.brand')}</span>
        </Link>
        {/* Nav items - centered on mobile, right-aligned on desktop */}
        <div className="nav-items flex gap-0.5 sm:gap-2 items-center flex-nowrap min-w-0 flex-shrink">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={`!hidden sm:!inline-flex text-base px-1.5 sm:px-2 lg:px-4 py-2.5 !transition-none hover:!bg-transparent flex-shrink-0 ${location.pathname === '/' ? '!text-[#3F51B5] font-semibold underline underline-offset-4' : '!text-[#666] hover:!text-[#3F51B5]'}`}
          >
            <Link to="/">Home</Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={`text-base px-1.5 sm:px-2 lg:px-4 py-2.5 !transition-none hover:!bg-transparent flex-shrink-0 ${location.pathname === '/map' ? '!text-[#3F51B5] font-semibold underline underline-offset-4' : '!text-[#666] hover:!text-[#3F51B5]'}`}
          >
            <Link to="/map">
              <span className="sm:hidden">View</span>
              <span className="hidden sm:inline">Map View</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={`text-base px-1.5 sm:px-2 lg:px-4 py-2.5 !transition-none hover:!bg-transparent flex-shrink-0 ${location.pathname === '/info' ? '!text-[#3F51B5] font-semibold underline underline-offset-4' : '!text-[#666] hover:!text-[#3F51B5]'}`}
          >
            <Link to="/info">
              <span className="sm:hidden">FAQ</span>
              <span className="hidden sm:inline">eAuction FAQ</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className={`text-base px-1.5 sm:px-2 lg:px-4 py-2.5 !transition-none hover:!bg-transparent flex-shrink-0 ${location.pathname === '/archive' ? '!text-[#3F51B5] font-semibold underline underline-offset-4' : '!text-[#666] hover:!text-[#3F51B5]'}`}
          >
            <Link to="/archive">Archive</Link>
          </Button>
        </div>
        {/* Language toggle - always visible in nav */}
        <div className="nav-language flex-shrink-0">
          <LanguageToggle />
        </div>
      </div>
    </nav>
  )
}

function AppContent() {
  return (
    <div className="min-h-screen flex flex-col">
      <GoogleAnalyticsPageView />
      <Navigation />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/info" element={<InfoPage />} />
          <Route path="/archive" element={<ArchivePage />} />
          <Route path="/t&c" element={<TermsAndConditionsPage />} />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  const { i18n } = useTranslation()
  
  // Update HTML lang attribute when language changes
  useEffect(() => {
    document.documentElement.lang = i18n.language || 'en'
  }, [i18n.language])
  
  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App

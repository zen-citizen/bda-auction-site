import { useEffect } from 'react'
import { Navigate, Link, Route, Routes, useLocation } from 'react-router-dom'
import { useStore } from './store'
import AuctionList from './screens/AuctionList'
import AuctionForm from './screens/AuctionForm'
import Preview from './screens/Preview'

export default function StaffApp() {
  const { reset, toast } = useStore()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="sp">
      <div className="sp-demo" role="note">
        <span><strong>Demo with sample data.</strong> Nothing here changes the website, and files you choose stay on this computer.</span>
        <button type="button" onClick={reset}>Reset demo</button>
      </div>
      <header className="sp-header">
        <div className="sp-header-in">
          <Link to="/" className="sp-brand">
            <img src="/bda_logo.png" width="36" height="36" alt="" />
            <span>BDA eAuction <small>Staff portal</small></span>
          </Link>
        </div>
      </header>
      <main className="sp-main">
        <Routes>
          <Route path="/" element={<AuctionList />} />
          <Route path="/auction/:id/edit" element={<AuctionForm />} />
          <Route path="/auction/:id/preview" element={<Preview />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <div className="sp-toast" role="status" aria-live="polite">{toast && <span>{toast}</span>}</div>
    </div>
  )
}

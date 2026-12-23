import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '../index.css'
import '../i18n/config'
import './staff.css'
import StaffApp from './StaffApp'
import { StoreProvider } from './store'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <StoreProvider>
        <StaffApp />
      </StoreProvider>
    </HashRouter>
  </React.StrictMode>,
)

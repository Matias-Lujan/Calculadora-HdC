import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App.tsx'

// The app opens on the glucose chart (`/glucose`): a launch or a reload of
// `/` lands there, before the router reads the address. Hoy stays in the
// bar.
if (window.location.pathname === '/') {
  window.history.replaceState(null, '', '/glucose')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

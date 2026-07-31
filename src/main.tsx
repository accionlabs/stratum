import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/theme.css'
import App from './App.tsx'

// The entry bundle executed, so the document is self-consistent: clear the
// stale-deploy reload guard (see index.html) and drop any cache-busting query.
try {
  sessionStorage.removeItem('stratum-reload-guard')
} catch {
  /* ignore */
}
if (location.search) history.replaceState(null, '', location.pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

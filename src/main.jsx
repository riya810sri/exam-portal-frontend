import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import testSocketManager from './config/testSocketConfig.js'

// Make testSocketManager available globally for debugging (but don't auto-connect)
window.testSocketManager = testSocketManager

// Log instructions for manual connection
if (import.meta.env.DEV) {
  console.log('🔧 [MAIN] Test socket manager loaded but not auto-connected')
  console.log('💡 [MAIN] To connect manually: window.testSocketManager.connect()')
  console.log('📊 [MAIN] To check status: window.testSocketManager.isConnected()')
} else {
  console.log('📦 [MAIN] Production mode - Test socket manager available but disabled')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

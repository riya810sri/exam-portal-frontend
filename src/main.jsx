import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import testSocketManager from './config/testSocketConfig.js'

// Initialize test socket for security event monitoring
console.log('🚀 [MAIN] Initializing test socket manager...')
testSocketManager.connect()

// Make testSocketManager available globally for debugging
window.testSocketManager = testSocketManager

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { CryptoProvider } from './context/CryptoContext'
import { AuthProvider } from './context/AuthContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CryptoProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </CryptoProvider>
  </StrictMode>,
)
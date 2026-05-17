import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#111b27',
            color: '#f0f6ff',
            border: '1px solid #1e3148',
            fontFamily: 'Sora, sans-serif',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#111b27' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#111b27' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
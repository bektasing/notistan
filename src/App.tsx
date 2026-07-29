import { Capacitor } from '@capacitor/core'
import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppWorkspace } from '@/components/layout/AppWorkspace'
import { ThemeProvider } from '@/components/layout/ThemeProvider'
import { LandingPage } from '@/pages/LandingPage'
import { useUIStore } from '@/store/useUIStore'

function isNativeRuntime() {
  const isTauri = '__TAURI__' in window || '__TAURI_INTERNALS__' in window
  return isTauri || Capacitor.isNativePlatform()
}

function HomeRoute() {
  return isNativeRuntime() ? <Navigate to="/app" replace /> : <LandingPage />
}

function App() {
  const language = useUIStore((state) => state.language)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/app" element={<AppWorkspace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App

import { useEffect } from 'react'

import { Sidebar } from '@/components/layout/Sidebar'
import { MainPanel } from '@/components/layout/MainPanel'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { ThemeProvider } from '@/components/layout/ThemeProvider'
import { initAuth } from '@/store/useAuthStore'

function App() {
  useEffect(() => {
    initAuth()
  }, [])

  return (
    <ThemeProvider>
      <div className="flex h-svh overflow-hidden bg-background text-foreground">
        <Sidebar />
        <MainPanel />
        <CommandPalette />
      </div>
    </ThemeProvider>
  )
}

export default App

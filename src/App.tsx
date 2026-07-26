import { Sidebar } from '@/components/layout/Sidebar'
import { MainPanel } from '@/components/layout/MainPanel'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { ThemeProvider } from '@/components/layout/ThemeProvider'

function App() {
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

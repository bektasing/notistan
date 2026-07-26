import { Sidebar } from '@/components/layout/Sidebar'
import { MainPanel } from '@/components/layout/MainPanel'
import { CommandPalette } from '@/components/layout/CommandPalette'

function App() {
  return (
    <div className="flex h-svh overflow-hidden bg-background text-foreground">
      <Sidebar />
      <MainPanel />
      <CommandPalette />
    </div>
  )
}

export default App

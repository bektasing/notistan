import { useEffect } from 'react'

import { Sidebar } from '@/components/layout/Sidebar'
import { MainPanel } from '@/components/layout/MainPanel'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { AuthScreen } from '@/components/layout/AuthScreen'
import { ResetPasswordScreen } from '@/components/layout/ResetPasswordScreen'
import { initAuth } from '@/store/useAuthStore'

export function AppWorkspace() {
  useEffect(() => {
    initAuth()
  }, [])

  return (
    <div className="flex h-svh overflow-hidden bg-background text-foreground">
      <Sidebar />
      <MainPanel />
      <CommandPalette />
      <AuthScreen />
      <ResetPasswordScreen />
    </div>
  )
}

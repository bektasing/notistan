import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'

import { Sidebar } from '@/components/layout/Sidebar'
import { MainPanel } from '@/components/layout/MainPanel'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { AuthScreen } from '@/components/layout/AuthScreen'
import { ResetPasswordScreen } from '@/components/layout/ResetPasswordScreen'
import { AppTutorial } from '@/components/layout/AppTutorial'
import { UndoToast } from '@/components/layout/UndoToast'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useTranslation } from '@/hooks/use-translation'
import { initAuth } from '@/store/useAuthStore'
import { useStore } from '@/store/useStore'

export function AppWorkspace() {
  const { t } = useTranslation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    useStore.getState().purgeExpiredTrash()
    initAuth()
  }, [])

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background text-foreground md:flex-row">
      <header className="flex min-h-14 shrink-0 items-center justify-between border-b px-3 md:hidden">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('workspace.openMenu')}
          onClick={() => setMobileMenuOpen(true)}
        >
          <Menu />
        </Button>
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold">Notistan</span>
          <img src="/notistan-logo.png" alt="" className="size-7 shrink-0 object-contain" />
        </div>
      </header>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          className="w-[min(88vw,22rem)] gap-0 overflow-hidden p-0"
        >
          <SheetTitle className="sr-only">{t('workspace.navigation')}</SheetTitle>
          <Sidebar mobile onNavigate={() => setMobileMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="hidden h-full md:flex">
        <Sidebar />
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <MainPanel />
      </div>
      <CommandPalette />
      <AuthScreen />
      <ResetPasswordScreen />
      <AppTutorial />
      <UndoToast />
    </div>
  )
}

import { useState } from 'react'
import { CalendarDays, Mail, Settings, TriangleAlert } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { APP_VERSION } from '@/lib/version'
import { cn } from '@/lib/utils'

const memberSinceFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

export function SettingsDialog({ iconOnly = false }: { iconOnly?: boolean }) {
  const [open, setOpen] = useState(false)
  const session = useAuthStore((s) => s.session)
  const deleteAccount = useAuthStore((s) => s.deleteAccount)

  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const handleDeleteAccount = async () => {
    if (!session) return
    const confirmed = window.confirm(
      'Hesabınızı ve buluttaki tüm verilerinizi kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.',
    )
    if (!confirmed) return

    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteAccount()
      setOpen(false)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Hesap silinemedi')
    } finally {
      setDeleting(false)
    }
  }

  const memberSince = session?.user.created_at
    ? memberSinceFormatter.format(new Date(session.user.created_at))
    : null

  return (
    <>
      <Button
        variant="ghost"
        className={cn('w-full', iconOnly ? 'justify-center px-0' : 'justify-start')}
        aria-label="Ayarlar"
        title="Ayarlar"
        onClick={() => setOpen(true)}
      >
        <Settings data-icon={iconOnly ? undefined : 'inline-start'} />
        {!iconOnly && 'Ayarlar'}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ayarlar</DialogTitle>
            <DialogDescription>Görünüm ve hesap tercihleri</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Görünüm</span>
              <ThemeToggle />
            </div>

            {session && (
              <>
                <Separator />
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    Hesap Bilgileri
                  </span>
                  <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/40 p-3">
                    <div className="flex items-center gap-2.5">
                      <Mail className="size-4 shrink-0 text-muted-foreground" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[11px] text-muted-foreground">E-posta</span>
                        <span className="truncate text-sm font-medium">{session.user.email}</span>
                      </div>
                    </div>
                    {memberSince && (
                      <div className="flex items-center gap-2.5">
                        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="text-[11px] text-muted-foreground">Üyelik Tarihi</span>
                          <span className="text-sm font-medium">{memberSince}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Tehlikeli Bölge
                  </span>
                  <Button
                    variant="destructive"
                    disabled={deleting}
                    onClick={() => void handleDeleteAccount()}
                  >
                    <TriangleAlert data-icon="inline-start" />
                    {deleting ? 'Siliniyor...' : 'Hesabımı Sil'}
                  </Button>
                  {deleteError && (
                    <p className="text-xs text-destructive">{deleteError}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Hesabınız ve buluttaki tüm verileriniz kalıcı olarak silinir.
                  </p>
                </div>
              </>
            )}

            <Separator />
            <p className="text-xs text-muted-foreground">Notistan sürüm {APP_VERSION}</p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

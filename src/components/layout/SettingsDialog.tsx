import { useState } from 'react'
import { Settings, TriangleAlert } from 'lucide-react'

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

export function SettingsDialog() {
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

  return (
    <>
      <Button
        variant="ghost"
        className="w-full justify-start"
        onClick={() => setOpen(true)}
      >
        <Settings data-icon="inline-start" />
        Ayarlar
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

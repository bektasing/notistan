import { useState } from 'react'
import { CalendarDays, KeyRound, Mail, Settings, TriangleAlert } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { ExportDialog } from '@/components/layout/ExportDialog'
import { CloudSyncStatusIcon, SYNC_STATUS_META } from '@/components/layout/CloudSyncStatus'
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
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const signOut = useAuthStore((s) => s.signOut)
  const deleteAccount = useAuthStore((s) => s.deleteAccount)
  const updatePassword = useAuthStore((s) => s.updatePassword)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)

  const [signingOut, setSigningOut] = useState(false)

  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState(false)

  const statusMeta = SYNC_STATUS_META[syncStatus]

  const handleSignIn = () => {
    setOpen(false)
    setAuthScreenOpen(true)
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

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

  const handleChangePassword = async () => {
    if (!oldPassword) {
      setPasswordError('Mevcut şifrenizi girin')
      return
    }
    if (newPassword.length < 6) {
      setPasswordError('Yeni şifre en az 6 karakter olmalı')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Yeni şifreler eşleşmiyor')
      return
    }
    if (!session?.user.email) {
      setPasswordError('Oturum bulunamadı')
      return
    }
    setChangingPassword(true)
    setPasswordError(null)
    setPasswordSuccess(false)
    try {
      if (!supabase) throw new Error('Supabase yapılandırılmadı')
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: oldPassword,
      })
      if (reauthError) {
        setPasswordError('Mevcut şifre yanlış')
        return
      }
      await updatePassword(newPassword)
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess(true)
      setTimeout(() => setPasswordDialogOpen(false), 1200)
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Şifre güncellenemedi')
    } finally {
      setChangingPassword(false)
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

            <Separator />
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Bulut Senkronizasyonu
              </span>
              {!isSupabaseConfigured && (
                <p className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                  Bulut senkronizasyonu yapılandırılmadı. VITE_SUPABASE_URL ve
                  VITE_SUPABASE_ANON_KEY ortam değişkenlerini ayarlayın.
                </p>
              )}
              {isSupabaseConfigured && !session && (
                <Button variant="outline" onClick={handleSignIn}>
                  Giriş Yap / Kayıt Ol
                </Button>
              )}
              {isSupabaseConfigured && session && (
                <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/40 p-3">
                  <div className="flex items-center gap-2.5">
                    <CloudSyncStatusIcon status={syncStatus} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">{session.user.email}</span>
                      <span className={cn('text-[11px]', statusMeta.className)}>
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>
                  <Button variant="outline" disabled={signingOut} onClick={() => void handleSignOut()}>
                    {signingOut ? 'Çıkış yapılıyor...' : 'Çıkış Yap'}
                  </Button>
                </div>
              )}
            </div>

            <Separator />
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">Veri</span>
              <ExportDialog />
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
                    Şifreyi Değiştir
                  </span>
                  <Button variant="outline" onClick={() => setPasswordDialogOpen(true)}>
                    <KeyRound data-icon="inline-start" />
                    Şifreyi Değiştir
                  </Button>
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

      <Dialog
        open={passwordDialogOpen}
        onOpenChange={(next) => {
          setPasswordDialogOpen(next)
          if (!next) {
            setOldPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setPasswordError(null)
            setPasswordSuccess(false)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Şifreyi Değiştir</DialogTitle>
            <DialogDescription>
              Devam etmek için mevcut şifrenizi ve yeni şifrenizi girin.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">Eski Şifre</span>
              <Input
                type="password"
                value={oldPassword}
                onChange={(e) => {
                  setOldPassword(e.target.value)
                  setPasswordError(null)
                  setPasswordSuccess(false)
                }}
                placeholder="Mevcut şifreniz"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">Yeni Şifre</span>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  setPasswordError(null)
                  setPasswordSuccess(false)
                }}
                placeholder="En az 6 karakter"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">Yeni Şifre (Tekrar)</span>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setPasswordError(null)
                  setPasswordSuccess(false)
                }}
                placeholder="Yeni şifrenizi tekrar girin"
              />
            </div>
            {passwordError && <p className="text-xs text-destructive">{passwordError}</p>}
            {passwordSuccess && (
              <p className="text-xs text-green-600 dark:text-green-400">
                Şifreniz başarıyla güncellendi.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>
              İptal
            </Button>
            <Button disabled={changingPassword} onClick={() => void handleChangePassword()}>
              {changingPassword ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

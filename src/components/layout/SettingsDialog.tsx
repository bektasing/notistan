import { useState } from 'react'
import { CalendarDays, KeyRound, Mail, Settings, TriangleAlert } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { LANGUAGE_LABELS, type Language } from '@/lib/i18n'
import { useTranslation } from '@/hooks/use-translation'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { ExportDialog } from '@/components/layout/ExportDialog'
import { CloudSyncStatusIcon, SYNC_STATUS_META } from '@/components/layout/CloudSyncStatus'
import { APP_VERSION } from '@/lib/version'
import { cn } from '@/lib/utils'

const LANGUAGES: Language[] = ['tr', 'en', 'es']

export function SettingsDialog({ iconOnly = false }: { iconOnly?: boolean }) {
  const { t, language } = useTranslation()
  const [open, setOpen] = useState(false)
  const session = useAuthStore((s) => s.session)
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const signOut = useAuthStore((s) => s.signOut)
  const deleteAccount = useAuthStore((s) => s.deleteAccount)
  const updatePassword = useAuthStore((s) => s.updatePassword)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)
  const setLanguage = useUIStore((s) => s.setLanguage)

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

  const memberSinceFormatter = new Intl.DateTimeFormat(
    language === 'tr' ? 'tr-TR' : language === 'es' ? 'es-ES' : 'en-US',
    { day: '2-digit', month: 'long', year: 'numeric' },
  )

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
    const confirmed = window.confirm(t('settings.deleteAccountConfirm'))
    if (!confirmed) return

    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteAccount()
      setOpen(false)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : t('settings.errorDeleteAccountFailed'))
    } finally {
      setDeleting(false)
    }
  }

  const handleChangePassword = async () => {
    if (!oldPassword) {
      setPasswordError(t('settings.errorOldPasswordRequired'))
      return
    }
    if (newPassword.length < 6) {
      setPasswordError(t('settings.errorPasswordTooShort'))
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('settings.errorPasswordMismatch'))
      return
    }
    if (!session?.user.email) {
      setPasswordError(t('settings.errorNoSession'))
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
        setPasswordError(t('settings.errorWrongOldPassword'))
        return
      }
      await updatePassword(newPassword)
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess(true)
      setTimeout(() => setPasswordDialogOpen(false), 1200)
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : t('settings.errorPasswordUpdateFailed'))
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
        aria-label={t('settings.title')}
        title={t('settings.title')}
        onClick={() => setOpen(true)}
      >
        <Settings data-icon={iconOnly ? undefined : 'inline-start'} />
        {!iconOnly && t('settings.title')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('settings.title')}</DialogTitle>
            <DialogDescription>{t('settings.description')}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {t('settings.appearance')}
              </span>
              <ThemeToggle />
            </div>

            <Separator />
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {t('settings.language')}
              </span>
              <Select
                value={language}
                onValueChange={(value) => {
                  if (value) setLanguage(value as Language)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem key={lang} value={lang}>
                      {LANGUAGE_LABELS[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {t('settings.cloudSync')}
              </span>
              {!isSupabaseConfigured && (
                <p className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                  {t('settings.cloudNotConfigured')}
                </p>
              )}
              {isSupabaseConfigured && !session && (
                <Button variant="outline" onClick={handleSignIn}>
                  {t('settings.signInSignUp')}
                </Button>
              )}
              {isSupabaseConfigured && session && (
                <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/40 p-3">
                  <div className="flex items-center gap-2.5">
                    <CloudSyncStatusIcon status={syncStatus} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">{session.user.email}</span>
                      <span className={cn('text-[11px]', statusMeta.className)}>
                        {t(statusMeta.labelKey)}
                      </span>
                    </div>
                  </div>
                  <Button variant="outline" disabled={signingOut} onClick={() => void handleSignOut()}>
                    {signingOut ? t('settings.signingOut') : t('settings.signOut')}
                  </Button>
                </div>
              )}
            </div>

            <Separator />
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t('settings.data')}</span>
              <ExportDialog />
            </div>

            {session && (
              <>
                <Separator />
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t('settings.accountInfo')}
                  </span>
                  <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/40 p-3">
                    <div className="flex items-center gap-2.5">
                      <Mail className="size-4 shrink-0 text-muted-foreground" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[11px] text-muted-foreground">
                          {t('settings.email')}
                        </span>
                        <span className="truncate text-sm font-medium">{session.user.email}</span>
                      </div>
                    </div>
                    {memberSince && (
                      <div className="flex items-center gap-2.5">
                        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="text-[11px] text-muted-foreground">
                            {t('settings.memberSince')}
                          </span>
                          <span className="text-sm font-medium">{memberSince}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t('settings.changePassword')}
                  </span>
                  <Button variant="outline" onClick={() => setPasswordDialogOpen(true)}>
                    <KeyRound data-icon="inline-start" />
                    {t('settings.changePassword')}
                  </Button>
                </div>

                <Separator />
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t('settings.dangerZone')}
                  </span>
                  <Button
                    variant="destructive"
                    disabled={deleting}
                    onClick={() => void handleDeleteAccount()}
                  >
                    <TriangleAlert data-icon="inline-start" />
                    {deleting ? t('settings.deleting') : t('settings.deleteAccount')}
                  </Button>
                  {deleteError && (
                    <p className="text-xs text-destructive">{deleteError}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{t('settings.deleteAccountNote')}</p>
                </div>
              </>
            )}

            <Separator />
            <p className="text-xs text-muted-foreground">
              {t('settings.versionLabel', { version: APP_VERSION })}
            </p>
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
            <DialogTitle>{t('settings.passwordDialogTitle')}</DialogTitle>
            <DialogDescription>{t('settings.passwordDialogDescription')}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">{t('settings.oldPasswordLabel')}</span>
              <Input
                type="password"
                value={oldPassword}
                onChange={(e) => {
                  setOldPassword(e.target.value)
                  setPasswordError(null)
                  setPasswordSuccess(false)
                }}
                placeholder={t('settings.oldPasswordPlaceholder')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">{t('settings.newPasswordLabel')}</span>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  setPasswordError(null)
                  setPasswordSuccess(false)
                }}
                placeholder={t('settings.newPasswordPlaceholder')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground">
                {t('settings.confirmPasswordLabel')}
              </span>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setPasswordError(null)
                  setPasswordSuccess(false)
                }}
                placeholder={t('settings.confirmPasswordPlaceholder')}
              />
            </div>
            {passwordError && <p className="text-xs text-destructive">{passwordError}</p>}
            {passwordSuccess && (
              <p className="text-xs text-green-600 dark:text-green-400">
                {t('settings.passwordUpdatedSuccess')}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button disabled={changingPassword} onClick={() => void handleChangePassword()}>
              {changingPassword ? t('settings.passwordUpdating') : t('settings.passwordUpdateButton')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

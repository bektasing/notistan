import { useState } from 'react'
import {
  CalendarDays,
  ExternalLink,
  KeyRound,
  Mail,
  Settings,
  TriangleAlert,
} from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { LANGUAGE_LABELS, type Language } from '@/lib/i18n'
import { useTranslation } from '@/hooks/use-translation'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { ExportDialog } from '@/components/layout/ExportDialog'
import { ConfirmDialog } from '@/components/layout/ConfirmDialog'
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
  const autoSyncEnabled = useUIStore((s) => s.autoSyncEnabled)
  const setAutoSyncEnabled = useUIStore((s) => s.setAutoSyncEnabled)

  const [signingOut, setSigningOut] = useState(false)

  const [deleting, setDeleting] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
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
        <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%_-_1rem)] max-w-3xl gap-5 overflow-y-auto overscroll-contain rounded-2xl bg-background/95 p-4 shadow-2xl [scrollbar-width:none] sm:max-h-[90vh] sm:w-full sm:rounded-3xl sm:p-7 [&::-webkit-scrollbar]:hidden">
          <DialogHeader className="gap-1.5 pr-8">
            <DialogTitle className="text-xl tracking-tight sm:text-2xl">
              {t('settings.title')}
            </DialogTitle>
            <DialogDescription className="leading-relaxed">
              {t('settings.description')}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('settings.appearance')}
              </h3>
              <ThemeToggle />
            </section>

            <section className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('settings.language')}
              </h3>
              <Select
                value={language}
                onValueChange={(value) => {
                  if (value) setLanguage(value as Language)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{() => LANGUAGE_LABELS[language]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {LANGUAGES.map((lang) => (
                      <SelectItem key={lang} value={lang}>
                        {LANGUAGE_LABELS[lang]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </section>

            <section className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('settings.cloudSync')}
              </h3>
              <div className="flex flex-col gap-3">
                <label
                  htmlFor="auto-sync"
                  className="flex min-h-16 cursor-pointer items-center gap-4 rounded-xl border bg-background p-4 transition-colors hover:bg-muted/50"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm font-medium">{t('settings.autoSync')}</span>
                    <span className="text-xs leading-relaxed text-muted-foreground">
                      {t('settings.autoSyncDescription')}
                    </span>
                  </span>
                  <Checkbox
                    id="auto-sync"
                    checked={autoSyncEnabled}
                    onCheckedChange={setAutoSyncEnabled}
                    aria-label={t('settings.autoSync')}
                  />
                </label>

                {!isSupabaseConfigured && (
                  <p className="rounded-xl border bg-background p-3 text-sm leading-relaxed text-muted-foreground">
                    {t('settings.cloudNotConfigured')}
                  </p>
                )}
                {isSupabaseConfigured && !session && (
                  <Button className="w-full sm:w-auto" variant="outline" onClick={handleSignIn}>
                    {t('settings.signInSignUp')}
                  </Button>
                )}
                {isSupabaseConfigured && session && (
                  <div className="rounded-xl border bg-background p-4">
                    <div className="flex items-center gap-3">
                      <CloudSyncStatusIcon status={syncStatus} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{session.user.email}</p>
                        <p className={cn('text-xs', statusMeta.className)}>
                          {t(statusMeta.labelKey)}
                        </p>
                      </div>
                    </div>
                    <Button
                      className="mt-4 w-full sm:w-auto"
                      variant="outline"
                      disabled={signingOut}
                      onClick={() => void handleSignOut()}
                    >
                      {signingOut ? t('settings.signingOut') : t('settings.signOut')}
                    </Button>
                  </div>
                )}
              </div>
            </section>

            <section className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('settings.data')}
              </h3>
              <ExportDialog />
            </section>

            {session && (
              <>
                <section className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t('settings.accountInfo')}
                  </h3>
                  <div className="flex flex-col gap-4 rounded-xl border bg-background p-4">
                    <div className="flex items-center gap-3">
                      <Mail className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] text-muted-foreground">{t('settings.email')}</p>
                        <p className="truncate text-sm font-medium">{session.user.email}</p>
                      </div>
                    </div>
                    {memberSince && (
                      <div className="flex items-center gap-3">
                        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="text-[11px] text-muted-foreground">{t('settings.memberSince')}</p>
                          <p className="text-sm font-medium">{memberSince}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                <section className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4 sm:p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t('settings.changePassword')}
                  </h3>
                  <Button
                    className="w-full sm:w-fit"
                    variant="outline"
                    onClick={() => setPasswordDialogOpen(true)}
                  >
                    <KeyRound data-icon="inline-start" />
                    {t('settings.changePassword')}
                  </Button>
                </section>

                <section className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 sm:p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-destructive">
                    {t('settings.dangerZone')}
                  </h3>
                  <div className="flex flex-col items-start gap-3">
                    <Button
                      className="w-full sm:w-auto"
                      variant="destructive"
                      disabled={deleting}
                      onClick={() => setDeleteConfirmOpen(true)}
                    >
                      <TriangleAlert data-icon="inline-start" />
                      {deleting ? t('settings.deleting') : t('settings.deleteAccount')}
                    </Button>
                    {deleteError && <p className="text-sm text-destructive">{deleteError}</p>}
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {t('settings.deleteAccountNote')}
                    </p>
                  </div>
                </section>
              </>
            )}

            <a
              href="https://hamzabektas.xyz"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border bg-muted/40 px-4 py-3 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-5"
            >
              <span>{t('settings.developer')}</span>
              <ExternalLink className="size-4 text-muted-foreground" />
            </a>

            <div className="flex flex-col gap-4">
              <Separator />
              <p className="text-center text-xs text-muted-foreground">
                {t('settings.versionLabel', { version: APP_VERSION })}
              </p>
            </div>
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

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={t('settings.deleteAccountTitle')}
        description={t('settings.deleteAccountConfirm')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('settings.deleteAccount')}
        destructive
        onConfirm={handleDeleteAccount}
      />
    </>
  )
}

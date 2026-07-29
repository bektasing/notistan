import { useEffect, useState } from 'react'
import { CloudCheck, Eye, EyeOff, X } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { useTranslation } from '@/hooks/use-translation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type AuthTab = 'login' | 'register' | 'forgot'

export function AuthScreen() {
  const { t } = useTranslation()
  const open = useUIStore((s) => s.authScreenOpen)
  const setOpen = useUIStore((s) => s.setAuthScreenOpen)
  const signInWithPassword = useAuthStore((s) => s.signInWithPassword)
  const signUpWithPassword = useAuthStore((s) => s.signUpWithPassword)
  const resetPasswordForEmail = useAuthStore((s) => s.resetPasswordForEmail)

  const [tab, setTab] = useState<AuthTab>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [registered, setRegistered] = useState(false)

  const [resetEmail, setResetEmail] = useState('')
  const [resetSubmitting, setResetSubmitting] = useState(false)
  const [resetError, setResetError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)

  const resetAndClose = () => {
    setOpen(false)
    setTab('login')
    setEmail('')
    setPassword('')
    setPasswordConfirm('')
    setError(null)
    setRegistered(false)
    setSubmitting(false)
    setResetEmail('')
    setResetError(null)
    setResetSent(false)
    setResetSubmitting(false)
  }

  const handleForgotPasswordSubmit = async () => {
    const trimmedEmail = resetEmail.trim()
    if (!trimmedEmail) {
      setResetError(t('auth.errorEmailRequired'))
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setResetError(t('auth.errorEmailInvalid'))
      return
    }
    setResetSubmitting(true)
    setResetError(null)
    try {
      await resetPasswordForEmail(trimmedEmail)
      setResetSent(true)
    } catch (err) {
      setResetError(err instanceof Error ? err.message : t('auth.errorGeneric'))
    } finally {
      setResetSubmitting(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resetAndClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resetAndClose is stable enough for this listener's lifetime
  }, [open])

  if (!open) return null

  const validate = (): string | null => {
    const trimmedEmail = email.trim()
    if (!trimmedEmail) return t('auth.errorEmailRequired')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return t('auth.errorEmailInvalid')
    if (password.length < 6) return t('auth.errorPasswordTooShort')
    if (tab === 'register' && password !== passwordConfirm) return t('auth.errorPasswordMismatch')
    return null
  }

  const handleSubmit = async () => {
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      if (tab === 'register') {
        await signUpWithPassword(email.trim(), password)
        setRegistered(true)
      } else {
        await signInWithPassword(email.trim(), password)
        resetAndClose()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.errorGeneric'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background px-4 py-16 sm:items-center sm:py-8">
      <button
        type="button"
        aria-label={t('auth.close')}
        onClick={resetAndClose}
        className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground sm:top-4 sm:right-4"
      >
        <X className="size-4" />
      </button>

      <div className="flex w-full max-w-sm flex-col gap-6 sm:px-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CloudCheck className="size-5" />
          </div>
          <h1 className="text-lg font-semibold">{t('auth.cloudTitle')}</h1>
          <p className="text-sm text-muted-foreground">{t('auth.cloudSubtitle')}</p>
        </div>

        {tab !== 'forgot' && (
          <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
            <Button
              type="button"
              variant={tab === 'login' ? 'default' : 'ghost'}
              size="sm"
              className="flex-1"
              onClick={() => {
                setTab('login')
                setError(null)
                setRegistered(false)
              }}
            >
              {t('auth.login')}
            </Button>
            <Button
              type="button"
              variant={tab === 'register' ? 'default' : 'ghost'}
              size="sm"
              className="flex-1"
              onClick={() => {
                setTab('register')
                setError(null)
                setRegistered(false)
              }}
            >
              {t('auth.register')}
            </Button>
          </div>
        )}

        {tab === 'forgot' ? (
          resetSent ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4 text-center text-sm text-muted-foreground">
              <p>{t('auth.resetSentMessage', { email: resetEmail })}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setTab('login')
                  setResetSent(false)
                }}
              >
                {t('auth.backToLogin')}
              </Button>
            </div>
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                void handleForgotPasswordSubmit()
              }}
            >
              <p className="text-sm text-muted-foreground">{t('auth.forgotIntro')}</p>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reset-email"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t('auth.emailLabel')}
                </label>
                <Input
                  id="reset-email"
                  type="email"
                  autoFocus
                  value={resetEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value)
                    setResetError(null)
                  }}
                  placeholder={t('auth.emailPlaceholder')}
                />
              </div>

              {resetError && <p className="text-xs text-destructive">{resetError}</p>}

              <Button type="submit" disabled={resetSubmitting} className="mt-1">
                {resetSubmitting ? t('auth.sending') : t('auth.sendResetLink')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTab('login')
                  setResetError(null)
                }}
              >
                {t('auth.backToLogin')}
              </Button>
            </form>
          )
        ) : registered ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4 text-center text-sm text-muted-foreground">
            <p>{t('auth.registeredMessage', { email })}</p>
            <Button size="sm" variant="outline" onClick={() => setTab('login')}>
              {t('auth.backToLogin')}
            </Button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              void handleSubmit()
            }}
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-email" className="text-xs font-medium text-muted-foreground">
                {t('auth.emailLabel')}
              </label>
              <Input
                id="auth-email"
                type="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.emailPlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="text-xs font-medium text-muted-foreground">
                {t('auth.passwordLabel')}
              </label>
              <div className="relative">
                <Input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  className="pr-9"
                />
                <button
                  type="button"
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground sm:right-0 sm:size-8"
                >
                  {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </div>
              {tab === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email)
                    setResetError(null)
                    setResetSent(false)
                    setTab('forgot')
                  }}
                  className="flex min-h-11 items-center self-end text-xs text-muted-foreground hover:text-foreground hover:underline sm:min-h-0"
                >
                  {t('auth.forgotPassword')}
                </button>
              )}
            </div>

            {tab === 'register' && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-password-confirm"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t('auth.passwordConfirmLabel')}
                </label>
                <Input
                  id="auth-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder={t('auth.passwordConfirmPlaceholder')}
                  className={cn(
                    passwordConfirm && password !== passwordConfirm && 'border-destructive',
                  )}
                />
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={submitting} className="mt-1">
              {submitting
                ? t('auth.submitting')
                : tab === 'register'
                  ? t('auth.register')
                  : t('auth.login')}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

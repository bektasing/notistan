import { useEffect, useState } from 'react'
import { CloudCheck, Eye, EyeOff, X } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type AuthTab = 'login' | 'register' | 'forgot'

export function AuthScreen() {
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
      setResetError('E-posta adresi girin')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setResetError('Geçerli bir e-posta girin')
      return
    }
    setResetSubmitting(true)
    setResetError(null)
    try {
      await resetPasswordForEmail(trimmedEmail)
      setResetSent(true)
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Bir şeyler ters gitti')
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
    if (!trimmedEmail) return 'E-posta adresi girin'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return 'Geçerli bir e-posta girin'
    if (password.length < 6) return 'Şifre en az 6 karakter olmalı'
    if (tab === 'register' && password !== passwordConfirm) return 'Şifreler eşleşmiyor'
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
      setError(err instanceof Error ? err.message : 'Bir şeyler ters gitti')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      <button
        type="button"
        aria-label="Kapat"
        onClick={resetAndClose}
        className="absolute top-4 right-4 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="size-4" />
      </button>

      <div className="flex w-full max-w-sm flex-col gap-6 px-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CloudCheck className="size-5" />
          </div>
          <h1 className="text-lg font-semibold">Notistan Bulut</h1>
          <p className="text-sm text-muted-foreground">
            Verilerinizi cihazlar arasında eşitlemek için giriş yapın
          </p>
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
              Giriş Yap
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
              Kayıt Ol
            </Button>
          </div>
        )}

        {tab === 'forgot' ? (
          resetSent ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4 text-center text-sm text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">{resetEmail}</span> adresine bir
                şifre sıfırlama bağlantısı gönderildi. Gelen kutunuzu kontrol edin.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setTab('login')
                  setResetSent(false)
                }}
              >
                Giriş ekranına dön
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
              <p className="text-sm text-muted-foreground">
                E-posta adresinizi girin, şifre sıfırlama bağlantısını gönderelim.
              </p>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reset-email"
                  className="text-xs font-medium text-muted-foreground"
                >
                  E-posta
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
                  placeholder="ornek@eposta.com"
                />
              </div>

              {resetError && <p className="text-xs text-destructive">{resetError}</p>}

              <Button type="submit" disabled={resetSubmitting} className="mt-1">
                {resetSubmitting ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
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
                Giriş ekranına dön
              </Button>
            </form>
          )
        ) : registered ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4 text-center text-sm text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">{email}</span> adresine bir
              doğrulama e-postası gönderildi. Onayladıktan sonra giriş yapabilirsiniz.
            </p>
            <Button size="sm" variant="outline" onClick={() => setTab('login')}>
              Giriş ekranına dön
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
                E-posta
              </label>
              <Input
                id="auth-email"
                type="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@eposta.com"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="text-xs font-medium text-muted-foreground">
                Şifre
              </label>
              <div className="relative">
                <Input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="pr-9"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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
                  className="self-end text-xs text-muted-foreground hover:text-foreground hover:underline"
                >
                  Şifremi Unuttum?
                </button>
              )}
            </div>

            {tab === 'register' && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-password-confirm"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Şifre Tekrar
                </label>
                <Input
                  id="auth-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="Şifrenizi tekrar girin"
                  className={cn(
                    passwordConfirm && password !== passwordConfirm && 'border-destructive',
                  )}
                />
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={submitting} className="mt-1">
              {submitting
                ? 'Lütfen bekleyin...'
                : tab === 'register'
                  ? 'Kayıt Ol'
                  : 'Giriş Yap'}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

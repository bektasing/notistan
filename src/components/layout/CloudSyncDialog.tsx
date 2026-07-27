import { useState } from 'react'
import { Cloud, CloudOff, LoaderCircle, MailCheck } from 'lucide-react'

import { useAuthStore, type SyncStatus } from '@/store/useAuthStore'
import { isSupabaseConfigured } from '@/lib/supabase'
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
import { cn } from '@/lib/utils'

type AuthMode = 'magic-link' | 'password'

const STATUS_META: Record<SyncStatus, { label: string; className: string }> = {
  offline: { label: 'Çevrimdışı', className: 'text-muted-foreground' },
  syncing: { label: 'Eşitleniyor...', className: 'text-yellow-600 dark:text-yellow-400' },
  synced: { label: 'Eşitlendi', className: 'text-green-600 dark:text-green-400' },
  error: { label: 'Eşitleme hatası', className: 'text-destructive' },
}

export function CloudSyncStatusIcon({ status }: { status: SyncStatus }) {
  if (status === 'syncing') {
    return <LoaderCircle className="size-4 animate-spin text-yellow-600 dark:text-yellow-400" />
  }
  if (status === 'synced') {
    return <Cloud className="size-4 text-green-600 dark:text-green-400" />
  }
  if (status === 'error') {
    return <CloudOff className="size-4 text-destructive" />
  }
  return <CloudOff className="size-4 text-muted-foreground" />
}

export function CloudSyncDialog() {
  const session = useAuthStore((s) => s.session)
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const signInWithMagicLink = useAuthStore((s) => s.signInWithMagicLink)
  const signInWithPassword = useAuthStore((s) => s.signInWithPassword)
  const signUpWithPassword = useAuthStore((s) => s.signUpWithPassword)
  const signOut = useAuthStore((s) => s.signOut)

  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<AuthMode>('magic-link')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [linkSent, setLinkSent] = useState(false)

  const resetForm = () => {
    setEmail('')
    setPassword('')
    setError(null)
    setLinkSent(false)
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) resetForm()
  }

  const handleMagicLink = async () => {
    const trimmed = email.trim()
    if (!trimmed) return
    setSubmitting(true)
    setError(null)
    try {
      await signInWithMagicLink(trimmed)
      setLinkSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş linki gönderilemedi')
    } finally {
      setSubmitting(false)
    }
  }

  const handlePasswordAuth = async (kind: 'signin' | 'signup') => {
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) return
    setSubmitting(true)
    setError(null)
    try {
      if (kind === 'signin') {
        await signInWithPassword(trimmedEmail, password)
      } else {
        await signUpWithPassword(trimmedEmail, password)
      }
      setOpen(false)
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş başarısız oldu')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignOut = async () => {
    setSubmitting(true)
    try {
      await signOut()
      setOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  const statusMeta = STATUS_META[syncStatus]

  return (
    <>
      <Button
        variant="ghost"
        className="w-full justify-start"
        onClick={() => setOpen(true)}
      >
        <CloudSyncStatusIcon status={syncStatus} />
        <span className="flex-1 text-left">Bulut Senkronizasyonu</span>
        {session && (
          <span className={cn('text-[11px]', statusMeta.className)}>{statusMeta.label}</span>
        )}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulut Senkronizasyonu</DialogTitle>
            <DialogDescription>
              {session
                ? 'Verileriniz bu cihaz ile bulut arasında otomatik olarak eşitlenir.'
                : 'Verilerinizi cihazlar arasında eşitlemek için giriş yapın.'}
            </DialogDescription>
          </DialogHeader>

          {!isSupabaseConfigured && (
            <p className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              Bulut senkronizasyonu yapılandırılmadı. VITE_SUPABASE_URL ve
              VITE_SUPABASE_ANON_KEY ortam değişkenlerini ayarlayın.
            </p>
          )}

          {isSupabaseConfigured && session && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 rounded-md border border-border p-3 text-sm">
                <CloudSyncStatusIcon status={syncStatus} />
                <div className="flex flex-1 flex-col">
                  <span className="font-medium">{session.user.email}</span>
                  <span className={cn('text-xs', statusMeta.className)}>{statusMeta.label}</span>
                </div>
              </div>
              <Button variant="outline" disabled={submitting} onClick={handleSignOut}>
                Çıkış Yap
              </Button>
            </div>
          )}

          {isSupabaseConfigured && !session && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
                <Button
                  type="button"
                  variant={mode === 'magic-link' ? 'default' : 'ghost'}
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMode('magic-link')
                    setError(null)
                  }}
                >
                  Magic Link
                </Button>
                <Button
                  type="button"
                  variant={mode === 'password' ? 'default' : 'ghost'}
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMode('password')
                    setError(null)
                  }}
                >
                  Şifre ile
                </Button>
              </div>

              {mode === 'magic-link' && linkSent ? (
                <div className="flex flex-col items-center gap-2 py-4 text-center text-sm text-muted-foreground">
                  <MailCheck className="size-6 text-green-600 dark:text-green-400" />
                  <p>
                    <span className="font-medium text-foreground">{email}</span> adresine giriş
                    linki gönderildi. Gelen kutunuzu kontrol edin.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Input
                    type="email"
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@eposta.com"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && mode === 'magic-link') {
                        e.preventDefault()
                        void handleMagicLink()
                      }
                    }}
                  />
                  {mode === 'password' && (
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Şifre"
                    />
                  )}
                  {error && <p className="text-xs text-destructive">{error}</p>}
                </div>
              )}
            </div>
          )}

          {isSupabaseConfigured && !session && mode === 'magic-link' && !linkSent && (
            <DialogFooter>
              <Button disabled={submitting || !email.trim()} onClick={handleMagicLink}>
                {submitting ? 'Gönderiliyor...' : 'Giriş Linki Gönder'}
              </Button>
            </DialogFooter>
          )}

          {isSupabaseConfigured && !session && mode === 'password' && (
            <DialogFooter>
              <Button
                variant="outline"
                disabled={submitting || !email.trim() || !password}
                onClick={() => void handlePasswordAuth('signup')}
              >
                Kayıt Ol
              </Button>
              <Button
                disabled={submitting || !email.trim() || !password}
                onClick={() => void handlePasswordAuth('signin')}
              >
                Giriş Yap
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

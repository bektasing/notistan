import { useState } from 'react'
import { KeyRound } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function ResetPasswordScreen() {
  const active = useAuthStore((s) => s.passwordRecoveryActive)
  const updatePassword = useAuthStore((s) => s.updatePassword)
  const clearPasswordRecovery = useAuthStore((s) => s.clearPasswordRecovery)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  if (!active) return null

  const handleSubmit = async () => {
    if (newPassword.length < 6) {
      setError('Şifre en az 6 karakter olmalı')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Şifreler eşleşmiyor')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await updatePassword(newPassword)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şifre güncellenemedi')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      <div className="flex w-full max-w-sm flex-col gap-6 px-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <KeyRound className="size-5" />
          </div>
          <h1 className="text-lg font-semibold">Yeni Şifre Belirle</h1>
          <p className="text-sm text-muted-foreground">
            Sıfırlama bağlantısıyla giriş yaptınız. Devam etmek için yeni bir şifre belirleyin.
          </p>
        </div>

        {success ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4 text-center text-sm text-muted-foreground">
            <p>Şifreniz güncellendi.</p>
            <Button size="sm" onClick={clearPasswordRecovery}>
              Notistan'a Devam Et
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
              <label htmlFor="reset-password" className="text-xs font-medium text-muted-foreground">
                Yeni Şifre
              </label>
              <Input
                id="reset-password"
                type="password"
                autoFocus
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  setError(null)
                }}
                placeholder="En az 6 karakter"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reset-password-confirm"
                className="text-xs font-medium text-muted-foreground"
              >
                Yeni Şifre (Tekrar)
              </label>
              <Input
                id="reset-password-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setError(null)
                }}
                placeholder="Yeni şifrenizi tekrar girin"
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={submitting} className="mt-1">
              {submitting ? 'Lütfen bekleyin...' : 'Şifreyi Güncelle'}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

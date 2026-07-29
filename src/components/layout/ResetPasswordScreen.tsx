import { useState } from 'react'
import { KeyRound } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { useTranslation } from '@/hooks/use-translation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function ResetPasswordScreen() {
  const { t } = useTranslation()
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
      setError(t('settings.errorPasswordTooShort'))
      return
    }
    if (newPassword !== confirmPassword) {
      setError(t('settings.errorPasswordMismatch'))
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await updatePassword(newPassword)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.errorPasswordUpdateFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background px-4 py-16 sm:items-center sm:py-8">
      <div className="flex w-full max-w-sm flex-col gap-6 sm:px-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <KeyRound className="size-5" />
          </div>
          <h1 className="text-lg font-semibold">{t('resetPassword.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('resetPassword.subtitle')}</p>
        </div>

        {success ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border p-4 text-center text-sm text-muted-foreground">
            <p>{t('resetPassword.successMessage')}</p>
            <Button size="sm" onClick={clearPasswordRecovery}>
              {t('resetPassword.continueButton')}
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
                {t('settings.newPasswordLabel')}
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
                placeholder={t('settings.newPasswordPlaceholder')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reset-password-confirm"
                className="text-xs font-medium text-muted-foreground"
              >
                {t('settings.confirmPasswordLabel')}
              </label>
              <Input
                id="reset-password-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setError(null)
                }}
                placeholder={t('settings.confirmPasswordPlaceholder')}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <Button type="submit" disabled={submitting} className="mt-1">
              {submitting ? t('auth.submitting') : t('settings.passwordUpdateButton')}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

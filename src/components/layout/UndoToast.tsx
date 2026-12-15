import { useEffect } from 'react'
import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useUIStore } from '@/store/useUIStore'
import { useTranslation } from '@/hooks/use-translation'

export function UndoToast() {
  const { t } = useTranslation()
  const toast = useUIStore((s) => s.toast)
  const dismissToast = useUIStore((s) => s.dismissToast)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => {
      dismissToast()
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-xl border bg-popover px-3.5 py-2 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 animate-in fade-in slide-in-from-bottom-2 duration-150"
    >
      <span className="truncate">{toast.message}</span>
      {toast.actionLabel && toast.onAction && (
        <Button
          type="button"
          variant="secondary"
          size="xs"
          onClick={() => {
            toast.onAction?.()
            dismissToast()
          }}
        >
          {toast.actionLabel}
        </Button>
      )}
      <button
        type="button"
        aria-label={t('common.close')}
        onClick={dismissToast}
        className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}

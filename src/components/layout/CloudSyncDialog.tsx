import { useState } from 'react'
import { Cloud, CloudOff, LoaderCircle } from 'lucide-react'

import { useAuthStore, type SyncStatus } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { isSupabaseConfigured } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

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

export function CloudSyncDialog({ iconOnly = false }: { iconOnly?: boolean }) {
  const session = useAuthStore((s) => s.session)
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const signOut = useAuthStore((s) => s.signOut)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)

  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const statusMeta = STATUS_META[syncStatus]

  const handleClick = () => {
    if (!session) {
      setAuthScreenOpen(true)
      return
    }
    setOpen(true)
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

  return (
    <>
      <Button
        variant="ghost"
        className={cn('w-full', iconOnly ? 'justify-center px-0' : 'justify-start')}
        aria-label="Bulut Senkronizasyonu"
        title="Bulut Senkronizasyonu"
        onClick={handleClick}
      >
        <CloudSyncStatusIcon status={syncStatus} />
        {!iconOnly && (
          <>
            <span className="flex-1 text-left">Bulut Senkronizasyonu</span>
            {session && (
              <span className={cn('text-[11px]', statusMeta.className)}>{statusMeta.label}</span>
            )}
          </>
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulut Senkronizasyonu</DialogTitle>
            <DialogDescription>
              Verileriniz bu cihaz ile bulut arasında otomatik olarak eşitlenir.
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
        </DialogContent>
      </Dialog>
    </>
  )
}

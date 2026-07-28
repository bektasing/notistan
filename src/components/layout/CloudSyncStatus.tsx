import { Cloud, CloudOff, LoaderCircle } from 'lucide-react'

import type { SyncStatus } from '@/store/useAuthStore'

export const SYNC_STATUS_META: Record<SyncStatus, { label: string; className: string }> = {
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

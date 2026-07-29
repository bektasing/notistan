import { Cloud, CloudOff, LoaderCircle } from 'lucide-react'

import type { SyncStatus } from '@/store/useAuthStore'

export const SYNC_STATUS_META: Record<SyncStatus, { labelKey: string; className: string }> = {
  offline: { labelKey: 'syncStatus.offline', className: 'text-muted-foreground' },
  syncing: { labelKey: 'syncStatus.syncing', className: 'text-yellow-600 dark:text-yellow-400' },
  synced: { labelKey: 'syncStatus.synced', className: 'text-green-600 dark:text-green-400' },
  error: { labelKey: 'syncStatus.error', className: 'text-destructive' },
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

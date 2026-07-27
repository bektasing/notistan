import { supabase } from '@/lib/supabase'
import { useStore } from '@/store/useStore'
import type { Group, Note, Todo } from '@/types'

const LAST_SYNC_KEY = 'notistan-last-sync-version'

interface CloudSnapshot {
  groups: Group[]
  notes: Note[]
  todos: Todo[]
}

function getLocalSnapshot(): CloudSnapshot {
  const { groups, notes, todos } = useStore.getState()
  return { groups, notes, todos }
}

export async function pushToCloud(userId: string) {
  if (!supabase) return
  const { data, error } = await supabase
    .from('user_data')
    .upsert(
      { user_id: userId, data: getLocalSnapshot() },
      { onConflict: 'user_id' },
    )
    .select('updated_at')
    .single()

  if (error) throw error
  localStorage.setItem(LAST_SYNC_KEY, data.updated_at)
}

/**
 * Offline-first: only overwrites local state when the cloud row is newer
 * than the last version this device has seen; otherwise pushes local up.
 */
export async function syncWithCloud(userId: string) {
  if (!supabase) return

  const { data, error } = await supabase
    .from('user_data')
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error

  const lastSeenVersion = localStorage.getItem(LAST_SYNC_KEY)

  if (data && (!lastSeenVersion || data.updated_at > lastSeenVersion)) {
    const cloud = data.data as CloudSnapshot
    useStore.setState({
      groups: cloud.groups ?? [],
      notes: cloud.notes ?? [],
      todos: cloud.todos ?? [],
    })
    localStorage.setItem(LAST_SYNC_KEY, data.updated_at)
    return
  }

  await pushToCloud(userId)
}

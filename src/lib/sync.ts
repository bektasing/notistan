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

function getItemTimestamp(item: { updatedAt?: number; createdAt?: number }): number {
  return item.updatedAt ?? item.createdAt ?? 0
}

function mergeById<T extends { id: string; updatedAt?: number; createdAt?: number }>(
  localItems: T[],
  cloudItems: T[],
): T[] {
  const merged = new Map<string, T>()

  for (const item of cloudItems) {
    merged.set(item.id, item)
  }

  for (const localItem of localItems) {
    const cloudItem = merged.get(localItem.id)
    if (!cloudItem) {
      merged.set(localItem.id, localItem)
      continue
    }

    if (getItemTimestamp(localItem) >= getItemTimestamp(cloudItem)) {
      merged.set(localItem.id, localItem)
    }
  }

  return Array.from(merged.values())
}

function normalizeNote(note: Note): Note {
  return {
    ...note,
    groupId: note.groupId ?? null,
    isPinned: Boolean(note.isPinned),
    archivedAt: note.archivedAt ?? null,
    deletedAt: note.deletedAt ?? null,
  }
}

function mergeSnapshots(local: CloudSnapshot, cloud: CloudSnapshot): CloudSnapshot {
  const cloudGroups = cloud.groups ?? []
  const cloudNotes = (cloud.notes ?? []).map(normalizeNote)
  const cloudTodos = cloud.todos ?? []

  return {
    groups: mergeById(local.groups, cloudGroups),
    notes: mergeById(local.notes.map(normalizeNote), cloudNotes),
    todos: mergeById(local.todos, cloudTodos),
  }
}

function hasAnyLocalData(snapshot: CloudSnapshot): boolean {
  return (
    snapshot.groups.length > 0 ||
    snapshot.notes.length > 0 ||
    snapshot.todos.length > 0
  )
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
 * Offline-first sync with item-level merge protection:
 * - When the cloud row is newer than the last synced version on this device,
 *   merges local and cloud items by `id` + `updatedAt` so offline edits made on
 *   multiple devices are preserved instead of overwritten.
 */
export async function syncWithCloud(userId: string) {
  if (!supabase) return

  useStore.getState().purgeExpiredTrash()

  const { data, error } = await supabase
    .from('user_data')
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error

  const lastSeenVersion = localStorage.getItem(LAST_SYNC_KEY)
  const local = getLocalSnapshot()

  if (data && (!lastSeenVersion || data.updated_at > lastSeenVersion)) {
    const cloud = data.data as CloudSnapshot
    const nextSnapshot = hasAnyLocalData(local)
      ? mergeSnapshots(local, cloud)
      : {
          groups: cloud.groups ?? [],
          notes: (cloud.notes ?? []).map(normalizeNote),
          todos: cloud.todos ?? [],
        }

    useStore.setState({
      groups: nextSnapshot.groups,
      notes: nextSnapshot.notes,
      todos: nextSnapshot.todos,
    })

    if (
      hasAnyLocalData(local) &&
      JSON.stringify(nextSnapshot) !==
        JSON.stringify({
          groups: cloud.groups ?? [],
          notes: (cloud.notes ?? []).map(normalizeNote),
          todos: cloud.todos ?? [],
        })
    ) {
      await pushToCloud(userId)
      return
    }

    localStorage.setItem(LAST_SYNC_KEY, data.updated_at)
    return
  }

  await pushToCloud(userId)
}

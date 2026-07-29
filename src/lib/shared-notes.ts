import { supabase } from '@/lib/supabase'
import type { SharedFolderDocument, SharedNote, SharedNoteRole, Todo } from '@/types'

export const MAX_COLLABORATORS = 5

export interface SharedNoteRow {
  id: string
  title: string
  content: string
  owner_id: string
  collaborators: string[]
  member_roles?: Record<string, SharedNoteRole>
  todos: Todo[]
  documents?: SharedFolderDocument[]
  created_at: string
  updated_at: string
}

export function mapSharedNoteRow(row: SharedNoteRow): SharedNote {
  const collaborators = (row.collaborators ?? []).map((email) => email.toLowerCase())
  const memberRoles = Object.fromEntries(
    Object.entries(row.member_roles ?? {}).map(([email, role]) => [
      email.toLowerCase(),
      role === 'manager' ? 'manager' : 'member',
    ]),
  ) as Record<string, SharedNoteRole>
  const documents = Array.isArray(row.documents)
    ? row.documents.map((document) => ({
        ...document,
        content: document.content ?? '',
        todos: document.todos ?? [],
        createdAt: document.createdAt ?? row.created_at,
        updatedAt: document.updatedAt ?? row.updated_at,
      }))
    : [
        {
          id: row.id,
          title: row.title,
          content: row.content ?? '',
          todos: row.todos ?? [],
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        },
      ]

  return {
    id: row.id,
    title: row.title,
    ownerId: row.owner_id,
    collaborators,
    memberRoles,
    documents,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function listSharedNotes(): Promise<SharedNote[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('shared_notes')
    .select('*')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data as SharedNoteRow[]).map(mapSharedNoteRow)
}

export async function createSharedNote(ownerId: string, title: string): Promise<SharedNote> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { data, error } = await supabase.rpc('create_shared_folder', {
    folder_title: title,
  })
  if (error) throw error
  const note = mapSharedNoteRow(data as SharedNoteRow)
  if (note.ownerId !== ownerId) throw new Error('Paylaşımlı klasör sahibi doğrulanamadı')
  return note
}

export async function deleteSharedNote(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.rpc('delete_shared_folder', {
    target_folder_id: id,
  })
  if (error) throw error
}

export async function appendSharedFolderDocument(
  id: string,
  document: SharedFolderDocument,
): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.rpc('append_shared_document', {
    target_folder_id: id,
    new_document: document,
  })
  if (error) throw error
}

export async function removeSharedFolderDocument(
  id: string,
  documentId: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.rpc('remove_shared_document', {
    target_folder_id: id,
    target_document_id: documentId,
  })
  if (error) throw error
}

export async function persistSharedFolderDocuments(
  id: string,
  documents: SharedFolderDocument[],
): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase
    .from('shared_notes')
    .update({ documents })
    .eq('id', id)
    .select('id')
    .single()
  if (error) throw error
}

export async function renameSharedNote(id: string, title: string): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase
    .from('shared_notes')
    .update({ title })
    .eq('id', id)
    .select('id')
    .single()
  if (error) throw error
}

export async function setSharedNoteMembers(
  id: string,
  collaborators: string[],
  memberRoles: Record<string, SharedNoteRole>,
): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase
    .from('shared_notes')
    .update({ collaborators, member_roles: memberRoles })
    .eq('id', id)
    .select('id')
    .single()
  if (error) throw error
}

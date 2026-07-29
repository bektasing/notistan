import { supabase } from '@/lib/supabase'
import type {
  SharedFolderDocument,
  SharedFolderInvitation,
  SharedNote,
  SharedNoteRole,
  Todo,
} from '@/types'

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

export async function leaveSharedFolder(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.rpc('leave_shared_folder', {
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

interface SharedFolderInvitationRow {
  id: string
  folder_id: string
  folder_title: string
  invited_email: string
  inviter_email: string
  created_at: string
}

function mapSharedFolderInvitation(
  row: SharedFolderInvitationRow,
): SharedFolderInvitation {
  return {
    id: row.id,
    folderId: row.folder_id,
    folderTitle: row.folder_title,
    invitedEmail: row.invited_email,
    inviterEmail: row.inviter_email,
    createdAt: row.created_at,
  }
}

export async function listMySharedFolderInvitations() {
  if (!supabase) return []
  const { data, error } = await supabase.rpc(
    'list_my_pending_shared_folder_invitations',
  )
  if (error) throw error
  return ((data ?? []) as SharedFolderInvitationRow[]).map(
    mapSharedFolderInvitation,
  )
}

export async function listSharedFolderInvitations(folderId: string) {
  if (!supabase) return []
  const { data, error } = await supabase.rpc(
    'list_pending_shared_folder_invitations',
    { target_folder_id: folderId },
  )
  if (error) throw error
  return ((data ?? []) as SharedFolderInvitationRow[]).map(
    mapSharedFolderInvitation,
  )
}

export async function inviteToSharedFolder(
  folderId: string,
  email: string,
): Promise<SharedFolderInvitation> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { data, error } = await supabase.rpc('invite_to_shared_folder', {
    target_folder_id: folderId,
    target_email: email,
  })
  if (error) throw error
  return mapSharedFolderInvitation(data as SharedFolderInvitationRow)
}

export async function respondToSharedFolderInvitation(
  invitationId: string,
  accept: boolean,
) {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.rpc('respond_to_shared_folder_invitation', {
    target_invitation_id: invitationId,
    accept_invitation: accept,
  })
  if (error) throw error
}

export async function cancelSharedFolderInvitation(invitationId: string) {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.rpc('cancel_shared_folder_invitation', {
    target_invitation_id: invitationId,
  })
  if (error) throw error
}

import { supabase } from '@/lib/supabase'
import type { SharedNote, Todo } from '@/types'

export const MAX_COLLABORATORS = 5

export interface SharedNoteRow {
  id: string
  title: string
  content: string
  owner_id: string
  collaborators: string[]
  todos: Todo[]
  created_at: string
  updated_at: string
}

export function mapSharedNoteRow(row: SharedNoteRow): SharedNote {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    ownerId: row.owner_id,
    collaborators: row.collaborators ?? [],
    todos: row.todos ?? [],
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
  const { data, error } = await supabase
    .from('shared_notes')
    .insert({ owner_id: ownerId, title, content: '' })
    .select('*')
    .single()
  if (error) throw error
  return mapSharedNoteRow(data as SharedNoteRow)
}

export async function deleteSharedNote(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.from('shared_notes').delete().eq('id', id)
  if (error) throw error
}

export async function persistSharedNoteContent(id: string, content: string): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.from('shared_notes').update({ content }).eq('id', id)
  if (error) throw error
}

export async function persistSharedNoteTodos(id: string, todos: Todo[]): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.from('shared_notes').update({ todos }).eq('id', id)
  if (error) throw error
}

export async function renameSharedNote(id: string, title: string): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.from('shared_notes').update({ title }).eq('id', id)
  if (error) throw error
}

export async function setCollaborators(id: string, collaborators: string[]): Promise<void> {
  if (!supabase) throw new Error('Supabase yapılandırılmadı')
  const { error } = await supabase.from('shared_notes').update({ collaborators }).eq('id', id)
  if (error) throw error
}

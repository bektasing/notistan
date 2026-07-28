import { useEffect, useState } from 'react'
import { LoaderCircle, Trash2, UserPlus, Users2, X } from 'lucide-react'

import type { TodoActions } from '@/types'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { useSharedNotesStore } from '@/store/useSharedNotesStore'
import { MAX_COLLABORATORS } from '@/lib/shared-notes'
import { isSupabaseConfigured } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { NoteEditor } from '@/components/editor/NoteEditor'
import { TodoModule } from '@/components/todo/TodoModule'

type ShareTab = 'notes' | 'todos'

export function SharedNoteEditor() {
  const session = useAuthStore((s) => s.session)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)

  const notes = useSharedNotesStore((s) => s.notes)
  const error = useSharedNotesStore((s) => s.error)
  const activeNoteId = useSharedNotesStore((s) => s.activeNoteId)
  const activeContent = useSharedNotesStore((s) => s.activeContent)
  const activeTodos = useSharedNotesStore((s) => s.activeTodos)
  const saving = useSharedNotesStore((s) => s.saving)
  const updateActiveContent = useSharedNotesStore((s) => s.updateActiveContent)
  const renameActiveNote = useSharedNotesStore((s) => s.renameActiveNote)
  const inviteCollaborator = useSharedNotesStore((s) => s.inviteCollaborator)
  const removeCollaborator = useSharedNotesStore((s) => s.removeCollaborator)
  const deleteNote = useSharedNotesStore((s) => s.deleteNote)
  const addTodo = useSharedNotesStore((s) => s.addTodo)
  const deleteTodo = useSharedNotesStore((s) => s.deleteTodo)
  const moveTodoStatus = useSharedNotesStore((s) => s.moveTodoStatus)
  const reorderTodos = useSharedNotesStore((s) => s.reorderTodos)
  const addSubtask = useSharedNotesStore((s) => s.addSubtask)
  const toggleSubtask = useSharedNotesStore((s) => s.toggleSubtask)
  const deleteSubtask = useSharedNotesStore((s) => s.deleteSubtask)
  const updateTodoDetails = useSharedNotesStore((s) => s.updateTodoDetails)
  const setTodoCoverImage = useSharedNotesStore((s) => s.setTodoCoverImage)

  const [inviteEmail, setInviteEmail] = useState('')
  const [tab, setTab] = useState<ShareTab>('notes')

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null
  const isOwner = Boolean(session && activeNote && activeNote.ownerId === session.user.id)

  const todoActions: TodoActions = {
    addTodo,
    deleteTodo,
    moveTodoStatus,
    reorderTodos,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    updateTodoDetails,
    setTodoCoverImage,
  }

  useEffect(() => {
    setTab('notes')
  }, [activeNote?.id])

  if (!isSupabaseConfigured) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
        <Users2 className="size-8" />
        <p className="text-sm">
          Ortak notlar için bulut senkronizasyonu yapılandırılmalı (VITE_SUPABASE_URL /
          VITE_SUPABASE_ANON_KEY).
        </p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
        <Users2 className="size-8" />
        <p className="text-sm">Ortak notları kullanmak için giriş yapın</p>
        <Button size="sm" onClick={() => setAuthScreenOpen(true)}>
          Giriş Yap
        </Button>
      </div>
    )
  }

  if (!activeNote) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
        <Users2 className="size-8" />
        <p className="text-sm">Soldan bir ortak not seçin ya da yeni bir tane oluşturun</p>
      </div>
    )
  }

  const handleInvite = () => {
    const trimmed = inviteEmail.trim()
    if (!trimmed) return
    void inviteCollaborator(trimmed)
    setInviteEmail('')
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Users2 className="size-3.5" />
          Ortak Not
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
            <Button
              variant={tab === 'notes' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setTab('notes')}
            >
              Notlar
            </Button>
            <Button
              variant={tab === 'todos' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setTab('todos')}
            >
              Görevler
            </Button>
          </div>
          {saving && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <LoaderCircle className="size-3 animate-spin" />
              Kaydediliyor
            </span>
          )}
          {isOwner && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Notu sil"
              onClick={() => {
                if (window.confirm('Bu ortak not silinsin mi?')) {
                  void deleteNote(activeNote.id)
                }
              }}
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          )}
        </div>
      </div>
      <Separator />

      <div className="flex flex-wrap items-center justify-end gap-1.5 px-4 py-2.5">
        {activeNote.collaborators.map((email) => (
          <Badge key={email} variant="secondary" className="gap-1">
            {email}
            {isOwner && (
              <button
                type="button"
                aria-label={`${email} kaldır`}
                onClick={() => void removeCollaborator(email)}
                className="ml-0.5"
              >
                <X className="size-3" />
              </button>
            )}
          </Badge>
        ))}
        {isOwner && activeNote.collaborators.length < MAX_COLLABORATORS && (
          <div className="flex items-center gap-1">
            <Input
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleInvite()
                }
              }}
              placeholder="E-posta ile davet et"
              className="h-7 w-44 text-xs"
            />
            <Button variant="secondary" size="icon-sm" aria-label="Davet et" onClick={handleInvite}>
              <UserPlus className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
      {error && <p className="px-4 pb-2 text-xs text-destructive">{error}</p>}
      <Separator />

      {tab === 'notes' ? (
        <NoteEditor
          note={{ id: activeNote.id, title: activeNote.title, content: activeContent }}
          actions={{
            updateContent: (_id, content, title) => {
              updateActiveContent(content)
              if (title !== activeNote.title) void renameActiveNote(title)
            },
            debounceMs: 0,
          }}
        />
      ) : (
        <TodoModule todos={activeTodos} actions={todoActions} />
      )}
    </div>
  )
}

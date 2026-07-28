import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Plus, Trash2, UserPlus, Users2, X } from 'lucide-react'

import type { TodoActions } from '@/types'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { useSharedNotesStore } from '@/store/useSharedNotesStore'
import { MAX_COLLABORATORS } from '@/lib/shared-notes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { TodoModule } from '@/components/todo/TodoModule'
import { TodoViewToggle } from '@/components/todo/TodoViewToggle'
import { isSupabaseConfigured } from '@/lib/supabase'
import { cn } from '@/lib/utils'

type ShareTab = 'notes' | 'todos'

export function SharedNotesView() {
  const session = useAuthStore((s) => s.session)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)

  const notes = useSharedNotesStore((s) => s.notes)
  const loading = useSharedNotesStore((s) => s.loading)
  const error = useSharedNotesStore((s) => s.error)
  const activeNoteId = useSharedNotesStore((s) => s.activeNoteId)
  const activeContent = useSharedNotesStore((s) => s.activeContent)
  const activeTodos = useSharedNotesStore((s) => s.activeTodos)
  const saving = useSharedNotesStore((s) => s.saving)
  const fetchNotes = useSharedNotesStore((s) => s.fetchNotes)
  const createNote = useSharedNotesStore((s) => s.createNote)
  const selectNote = useSharedNotesStore((s) => s.selectNote)
  const updateActiveContent = useSharedNotesStore((s) => s.updateActiveContent)
  const renameActiveNote = useSharedNotesStore((s) => s.renameActiveNote)
  const inviteCollaborator = useSharedNotesStore((s) => s.inviteCollaborator)
  const removeCollaborator = useSharedNotesStore((s) => s.removeCollaborator)
  const deleteNote = useSharedNotesStore((s) => s.deleteNote)
  const reset = useSharedNotesStore((s) => s.reset)
  const addTodo = useSharedNotesStore((s) => s.addTodo)
  const deleteTodo = useSharedNotesStore((s) => s.deleteTodo)
  const moveTodoStatus = useSharedNotesStore((s) => s.moveTodoStatus)
  const reorderTodos = useSharedNotesStore((s) => s.reorderTodos)
  const addSubtask = useSharedNotesStore((s) => s.addSubtask)
  const toggleSubtask = useSharedNotesStore((s) => s.toggleSubtask)
  const deleteSubtask = useSharedNotesStore((s) => s.deleteSubtask)
  const updateTodoDetails = useSharedNotesStore((s) => s.updateTodoDetails)
  const setTodoCoverImage = useSharedNotesStore((s) => s.setTodoCoverImage)

  const [titleDraft, setTitleDraft] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [tab, setTab] = useState<ShareTab>('notes')

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const localEditRef = useRef(false)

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
    if (session) {
      void fetchNotes()
    }
    return () => reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when entering the section / when auth state flips
  }, [session?.user.id])

  useEffect(() => {
    setTitleDraft(activeNote?.title ?? '')
    setTab('notes')
  }, [activeNote?.id, activeNote?.title])

  // Preserve the caret position when content arrives from another collaborator
  // (postgres_changes) instead of from this textarea's own onChange.
  useEffect(() => {
    const unsubscribe = useSharedNotesStore.subscribe((state, prevState) => {
      if (state.activeContent === prevState.activeContent) return
      if (localEditRef.current) {
        localEditRef.current = false
        return
      }
      const el = textareaRef.current
      if (!el || document.activeElement !== el) return
      const oldValue = prevState.activeContent
      const newValue = state.activeContent
      const oldPos = el.selectionStart ?? oldValue.length
      const minLen = Math.min(oldValue.length, newValue.length)
      let prefix = 0
      while (prefix < minLen && oldValue[prefix] === newValue[prefix]) prefix++
      const newPos = oldPos <= prefix ? oldPos : prefix
      requestAnimationFrame(() => {
        el.setSelectionRange(newPos, newPos)
      })
    })
    return unsubscribe
  }, [])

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

  const handleCreate = () => {
    void createNote(session.user.id, 'Adsız Not')
  }

  const handleInvite = () => {
    const trimmed = inviteEmail.trim()
    if (!trimmed) return
    void inviteCollaborator(trimmed)
    setInviteEmail('')
  }

  const handleContentChange = (value: string) => {
    localEditRef.current = true
    updateActiveContent(value)
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex w-64 shrink-0 flex-col border-r border-border">
        <div className="flex items-center justify-between px-3 py-3">
          <h2 className="text-sm font-semibold">Ortak Notlar</h2>
          <Button variant="ghost" size="icon-sm" aria-label="Yeni ortak not" onClick={handleCreate}>
            <Plus className="size-4" />
          </Button>
        </div>
        <Separator />
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-0.5 p-2">
            {loading && (
              <div className="flex items-center justify-center py-6 text-muted-foreground">
                <LoaderCircle className="size-4 animate-spin" />
              </div>
            )}
            {!loading && notes.length === 0 && (
              <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
                Henüz ortak not yok
              </p>
            )}
            {notes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => selectNote(note.id)}
                className={cn(
                  'flex flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted',
                  note.id === activeNoteId && 'bg-muted font-medium',
                )}
              >
                <span className="line-clamp-1">{note.title || 'Adsız Not'}</span>
                {note.collaborators.length > 0 && (
                  <span className="text-[11px] text-muted-foreground">
                    {note.collaborators.length}/{MAX_COLLABORATORS} kişi
                  </span>
                )}
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        {!activeNote ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
            <Users2 className="size-8" />
            <p className="text-sm">Bir not seçin ya da yeni bir ortak not oluşturun</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <Input
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => {
                  if (titleDraft !== activeNote.title) void renameActiveNote(titleDraft)
                }}
                placeholder="Adsız Not"
                className="h-8 max-w-xs border-none bg-transparent px-0 text-base font-semibold shadow-none focus-visible:ring-0"
              />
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
                {tab === 'todos' && <TodoViewToggle />}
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
              <ScrollArea className="flex-1">
                <Textarea
                  ref={textareaRef}
                  value={activeContent}
                  onChange={(e) => handleContentChange(e.target.value)}
                  placeholder="Yazmaya başlayın... değişiklikler tüm katılımcılara anında yansır"
                  className="min-h-[60vh] resize-none rounded-none border-none px-6 py-5 text-sm leading-relaxed shadow-none focus-visible:ring-0"
                />
              </ScrollArea>
            ) : (
              <TodoModule todos={activeTodos} actions={todoActions} />
            )}
          </>
        )}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { FilePlus2, FolderLock, LoaderCircle, Users2 } from 'lucide-react'

import type { TodoActions } from '@/types'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { useSharedNotesStore } from '@/store/useSharedNotesStore'
import { useTranslation } from '@/hooks/use-translation'
import { isSupabaseConfigured } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { NoteEditor } from '@/components/editor/NoteEditor'
import { TodoModule } from '@/components/todo/TodoModule'

type ShareTab = 'notes' | 'todos'

export function SharedNoteEditor() {
  const { t } = useTranslation()
  const session = useAuthStore((s) => s.session)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)

  const notes = useSharedNotesStore((s) => s.notes)
  const error = useSharedNotesStore((s) => s.error)
  const activeNoteId = useSharedNotesStore((s) => s.activeNoteId)
  const activeDocumentId = useSharedNotesStore((s) => s.activeDocumentId)
  const activeContent = useSharedNotesStore((s) => s.activeContent)
  const activeTodos = useSharedNotesStore((s) => s.activeTodos)
  const saving = useSharedNotesStore((s) => s.saving)
  const updateActiveContent = useSharedNotesStore((s) => s.updateActiveContent)
  const renameActiveNote = useSharedNotesStore((s) => s.renameActiveNote)
  const addTodo = useSharedNotesStore((s) => s.addTodo)
  const deleteTodo = useSharedNotesStore((s) => s.deleteTodo)
  const moveTodoStatus = useSharedNotesStore((s) => s.moveTodoStatus)
  const reorderTodos = useSharedNotesStore((s) => s.reorderTodos)
  const addSubtask = useSharedNotesStore((s) => s.addSubtask)
  const toggleSubtask = useSharedNotesStore((s) => s.toggleSubtask)
  const deleteSubtask = useSharedNotesStore((s) => s.deleteSubtask)
  const updateTodoDetails = useSharedNotesStore((s) => s.updateTodoDetails)
  const setTodoCoverImage = useSharedNotesStore((s) => s.setTodoCoverImage)

  const [tab, setTab] = useState<ShareTab>('notes')

  const activeFolder = notes.find((note) => note.id === activeNoteId) ?? null
  const activeDocument =
    activeFolder?.documents.find((document) => document.id === activeDocumentId) ?? null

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
  }, [activeDocument?.id])

  if (!isSupabaseConfigured) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
        <Users2 className="size-8" />
        <p className="text-sm">{t('sharedEditor.notConfigured')}</p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
        <Users2 className="size-8" />
        <p className="text-sm">{t('sharedEditor.signInPrompt')}</p>
        <Button size="sm" onClick={() => setAuthScreenOpen(true)}>
          {t('auth.login')}
        </Button>
      </div>
    )
  }

  if (!activeFolder) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground">
        <Users2 className="size-8" />
        <p className="text-sm">{t('sharedEditor.selectNotePrompt')}</p>
      </div>
    )
  }

  if (!activeDocument) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
        <div className="relative flex size-14 items-center justify-center rounded-2xl border bg-muted/30">
          <FolderLock className="size-6" />
          <FilePlus2 className="absolute -right-1 -bottom-1 size-5 rounded-full bg-background p-0.5 text-foreground" />
        </div>
        <div className="max-w-sm">
          <p className="text-sm font-medium text-foreground">{activeFolder.title}</p>
          <p className="mt-1 text-sm leading-6">{t('sharedEditor.selectDocumentPrompt')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden animate-in fade-in duration-150">
      <div className="flex flex-col items-stretch gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Users2 className="size-3.5" />
          <span className="truncate">
            {t('sharedEditor.label')} · {activeFolder.title}
          </span>
        </span>
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
            <Button
              variant={tab === 'notes' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setTab('notes')}
            >
              {t('common.notesTab')}
            </Button>
            <Button
              variant={tab === 'todos' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setTab('todos')}
            >
              {t('common.tasksTab')}
            </Button>
          </div>
          {saving && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <LoaderCircle className="size-3 animate-spin" />
              {t('sharedEditor.saving')}
            </span>
          )}
        </div>
      </div>
      <Separator />
      {error && <p className="px-4 pb-2 text-xs text-destructive">{error}</p>}

      {tab === 'notes' ? (
        <div key="notes" className="flex min-h-0 flex-1 animate-in fade-in duration-150">
          <NoteEditor
            note={{
              id: activeDocument.id,
              title: activeDocument.title,
              content: activeContent,
            }}
            actions={{
              updateContent: (_id, content, title) => {
                updateActiveContent(content)
                if (title !== activeDocument.title) void renameActiveNote(title)
              },
              debounceMs: 0,
            }}
          />
        </div>
      ) : (
        <div key="todos" className="flex min-h-0 flex-1 animate-in fade-in duration-150">
          <TodoModule todos={activeTodos} actions={todoActions} />
        </div>
      )}
    </div>
  )
}

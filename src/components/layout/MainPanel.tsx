import {
  Archive,
  ArchiveRestore,
  FileText,
  Pin,
  RotateCcw,
  SquarePen,
  Trash2,
} from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { NotesSection } from '@/components/editor/NotesSection'
import { TodoModule } from '@/components/todo/TodoModule'
import { FilteredView } from '@/components/layout/FilteredView'
import { SharedNoteEditor } from '@/components/layout/SharedNoteEditor'
import { getFolderIcon, getFolderIconColorClass } from '@/lib/folder-appearance'
import { useTranslation } from '@/hooks/use-translation'
import { cn, stripHtml } from '@/lib/utils'

export function MainPanel() {
  const { t, language } = useTranslation()
  const activeGroupId = useStore((s) => s.activeGroupId)
  const groups = useStore((s) => s.groups)
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const activeItemId = useStore((s) => s.activeItemId)
  const addNote = useStore((s) => s.addNote)
  const setActiveGroup = useStore((s) => s.setActiveGroup)
  const setActiveItem = useStore((s) => s.setActiveItem)
  const unarchiveNote = useStore((s) => s.unarchiveNote)
  const restoreNote = useStore((s) => s.restoreNote)
  const addTodo = useStore((s) => s.addTodo)
  const deleteTodo = useStore((s) => s.deleteTodo)
  const moveTodoStatus = useStore((s) => s.moveTodoStatus)
  const reorderTodos = useStore((s) => s.reorderTodos)
  const addSubtask = useStore((s) => s.addSubtask)
  const toggleSubtask = useStore((s) => s.toggleSubtask)
  const deleteSubtask = useStore((s) => s.deleteSubtask)
  const updateTodoDetails = useStore((s) => s.updateTodoDetails)
  const setTodoCoverImage = useStore((s) => s.setTodoCoverImage)
  const activeView = useUIStore((s) => s.activeView)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const activeTagFilter = useUIStore((s) => s.activeTagFilter)
  const activeSection = useUIStore((s) => s.activeSection)

  const group = groups.find((g) => g.id === activeGroupId)
  const activeNote = activeItemId
    ? notes.find((n) => n.id === activeItemId) ?? null
    : null

  if (activeTagFilter) {
    return <FilteredView tag={activeTagFilter} />
  }

  if (activeSection === 'shared-notes') {
    return <SharedNoteEditor />
  }

  // Render folderless note or archived/trashed note directly when selected
  if (!group && activeNote) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden animate-in fade-in duration-150">
        <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-2">
            <FileText className="size-4 shrink-0 text-muted-foreground" />
            <h1 className="line-clamp-1 min-w-0 flex-1 text-sm font-semibold">
              {t('mainPanel.quickNotesTitle')}
            </h1>
          </div>
        </div>
        <Separator />
        {activeNote.deletedAt ? (
          <div className="flex items-center justify-between gap-2 border-b bg-destructive/10 px-4 py-2 text-xs text-destructive">
            <span className="flex items-center gap-1.5 font-medium">
              <Trash2 className="size-3.5 shrink-0" />
              {t('mainPanel.trashedBanner')}
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => restoreNote(activeNote.id)}
            >
              <RotateCcw className="size-3" />
              {t('sidebar.restoreNote')}
            </Button>
          </div>
        ) : activeNote.archivedAt ? (
          <div className="flex items-center justify-between gap-2 border-b bg-muted/60 px-4 py-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5 font-medium">
              <Archive className="size-3.5 shrink-0" />
              {t('mainPanel.archivedBanner')}
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => unarchiveNote(activeNote.id)}
            >
              <ArchiveRestore className="size-3" />
              {t('sidebar.unarchiveNote')}
            </Button>
          </div>
        ) : null}
        <div key="notes" className="flex min-h-0 flex-1 animate-in fade-in duration-150">
          <NotesSection groupId={null} />
        </div>
      </div>
    )
  }

  if (!activeGroupId || !group) {
    const recentNotes = [...notes.filter((n) => !n.archivedAt && !n.deletedAt)]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 6)
    const locale = language === 'tr' ? 'tr-TR' : language === 'es' ? 'es-ES' : 'en-US'

    const handleCreateQuickNote = () => {
      const id = addNote(null, t('sidebar.newNoteTitle'))
      setActiveGroup(null)
      setActiveView('notes')
      setActiveItem(id)
    }

    return (
      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-2xl flex-col justify-center gap-8 px-4 py-10 sm:px-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <img
              src="/notistan-logo.png"
              alt=""
              className="size-11 object-contain opacity-90"
            />
            <h1 className="text-xl font-semibold tracking-tight">
              {t('mainPanel.welcomeTitle')}
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              {t('mainPanel.welcomeSubtitle')}
            </p>
            <Button type="button" className="mt-1" onClick={handleCreateQuickNote}>
              <SquarePen data-icon="inline-start" />
              {t('mainPanel.createQuickNote')}
            </Button>
          </div>

          {recentNotes.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {t('mainPanel.recentNotes')}
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {recentNotes.map((note) => {
                  const noteGroup = note.groupId
                    ? groups.find((g) => g.id === note.groupId)
                    : null
                  const snippet = stripHtml(note.content)
                  const formattedDate = new Intl.DateTimeFormat(locale, {
                    day: 'numeric',
                    month: 'short',
                  }).format(note.updatedAt)

                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        setActiveGroup(note.groupId)
                        setActiveView('notes')
                        setActiveItem(note.id)
                      }}
                      className="flex flex-col gap-1.5 rounded-xl border bg-card/60 p-3.5 text-left transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex items-center gap-1.5">
                        {note.isPinned ? (
                          <Pin className="size-3.5 shrink-0 text-amber-500" />
                        ) : (
                          <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                        <span className="line-clamp-1 flex-1 text-sm font-medium">
                          {note.title || t('sidebar.untitledNote')}
                        </span>
                      </div>
                      <p className="line-clamp-2 min-h-[2.25rem] text-xs text-muted-foreground">
                        {snippet || t('filtered.emptyNote')}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-1 text-[11px] text-muted-foreground/80">
                        <span className="truncate">
                          {noteGroup?.name ?? t('mainPanel.quickNotesTitle')}
                        </span>
                        <span className="shrink-0">{formattedDate}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    )
  }

  const FolderIcon = getFolderIcon(group.icon)

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden animate-in fade-in duration-150">
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <FolderIcon
            className={cn('size-4 shrink-0', getFolderIconColorClass(group.color))}
          />
          <h1 className="line-clamp-1 min-w-0 flex-1 text-sm font-semibold">
            {group.name}
          </h1>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
          <Button
            variant={activeView === 'notes' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveView('notes')}
          >
            {t('common.notesTab')}
          </Button>
          <Button
            variant={activeView === 'todos' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveView('todos')}
          >
            {t('common.tasksTab')}
          </Button>
        </div>
      </div>
      <Separator />
      {activeView === 'notes' && activeNote?.deletedAt ? (
        <div className="flex items-center justify-between gap-2 border-b bg-destructive/10 px-4 py-2 text-xs text-destructive">
          <span className="flex items-center gap-1.5 font-medium">
            <Trash2 className="size-3.5 shrink-0" />
            {t('mainPanel.trashedBanner')}
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => restoreNote(activeNote.id)}
          >
            <RotateCcw className="size-3" />
            {t('sidebar.restoreNote')}
          </Button>
        </div>
      ) : activeView === 'notes' && activeNote?.archivedAt ? (
        <div className="flex items-center justify-between gap-2 border-b bg-muted/60 px-4 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5 font-medium">
            <Archive className="size-3.5 shrink-0" />
            {t('mainPanel.archivedBanner')}
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => unarchiveNote(activeNote.id)}
          >
            <ArchiveRestore className="size-3" />
            {t('sidebar.unarchiveNote')}
          </Button>
        </div>
      ) : null}
      {activeView === 'notes' ? (
        <div key="notes" className="flex min-h-0 flex-1 animate-in fade-in duration-150">
          <NotesSection groupId={group.id} />
        </div>
      ) : (
        <div key="todos" className="flex min-h-0 flex-1 animate-in fade-in duration-150">
          <TodoModule
            todos={todos.filter((todo) => todo.groupId === group.id)}
            activeItemId={activeItemId}
            actions={{
              addTodo: (text) => addTodo(group.id, text),
              deleteTodo,
              moveTodoStatus,
              reorderTodos: (status, orderedIds) => reorderTodos(group.id, status, orderedIds),
              addSubtask,
              toggleSubtask,
              deleteSubtask,
              updateTodoDetails,
              setTodoCoverImage,
            }}
          />
        </div>
      )}
    </div>
  )
}

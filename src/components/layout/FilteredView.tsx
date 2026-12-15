import { FileText, ListTodo, X } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { useTranslation } from '@/hooks/use-translation'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn, stripHtml } from '@/lib/utils'

interface FilteredViewProps {
  tag: string
}

export function FilteredView({ tag }: FilteredViewProps) {
  const { t } = useTranslation()
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const toggleTodo = useStore((s) => s.toggleTodo)
  const setActiveGroup = useStore((s) => s.setActiveGroup)
  const setActiveItem = useStore((s) => s.setActiveItem)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const setActiveTagFilter = useUIStore((s) => s.setActiveTagFilter)

  const matchingNotes = notes.filter(
    (note) => !note.deletedAt && !note.archivedAt && note.tags?.includes(tag),
  )
  const matchingTodos = todos.filter((todo) => todo.tags?.includes(tag))

  const openNote = (groupId: string | null, noteId: string) => {
    setActiveGroup(groupId)
    setActiveView('notes')
    setActiveItem(noteId)
    setActiveTagFilter(null)
  }

  const openTodo = (groupId: string, todoId: string) => {
    setActiveGroup(groupId)
    setActiveView('todos')
    setActiveItem(todoId)
    setActiveTagFilter(null)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden animate-in fade-in duration-150">
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3">
        <h1 className="line-clamp-1 min-w-0 flex-1 text-sm font-semibold">{t('filtered.title', { tag })}</h1>
        <Button variant="ghost" size="sm" onClick={() => setActiveTagFilter(null)}>
          <X data-icon="inline-start" />
          {t('filtered.close')}
        </Button>
      </div>
      <Separator />
      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto flex max-w-2xl flex-col gap-6 p-4">
          <div>
            <h2 className="mb-1 px-1 text-xs font-medium text-muted-foreground">
              {t('common.notesTab')}
            </h2>
            <div className="flex flex-col gap-0.5">
              {matchingNotes.map((note) => (
                <div
                  key={note.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openNote(note.groupId, note.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openNote(note.groupId, note.id)
                    }
                  }}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted"
                >
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                  <div className="flex min-w-0 flex-col">
                    <span className="line-clamp-1 text-sm font-medium">
                      {note.title || t('sidebar.untitledNote')}
                    </span>
                    <span className="line-clamp-1 text-xs text-muted-foreground">
                      {stripHtml(note.content) || t('filtered.emptyNote')}
                    </span>
                  </div>
                </div>
              ))}
              {matchingNotes.length === 0 && (
                <p className="px-2.5 py-3 text-xs text-muted-foreground">
                  {t('filtered.noTaggedNotes')}
                </p>
              )}
            </div>
          </div>
          <div>
            <h2 className="mb-1 px-1 text-xs font-medium text-muted-foreground">
              {t('common.tasksTab')}
            </h2>
            <div className="flex flex-col gap-0.5">
              {matchingTodos.map((todo) => (
                <div
                  key={todo.id}
                  className="flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted"
                >
                  <Checkbox
                    checked={todo.isCompleted}
                    onCheckedChange={() => toggleTodo(todo.id)}
                    aria-label={todo.text}
                  />
                  <button
                    type="button"
                    onClick={() => openTodo(todo.groupId, todo.id)}
                    className={cn(
                      'flex-1 truncate text-left text-sm',
                      todo.isCompleted && 'text-muted-foreground line-through',
                    )}
                  >
                    {todo.text}
                  </button>
                  <ListTodo className="size-4 shrink-0 text-muted-foreground" />
                </div>
              ))}
              {matchingTodos.length === 0 && (
                <p className="px-2.5 py-3 text-xs text-muted-foreground">
                  {t('filtered.noTaggedTasks')}
                </p>
              )}
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}

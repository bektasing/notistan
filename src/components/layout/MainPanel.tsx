import { NotebookText } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { NotesSection } from '@/components/editor/NotesSection'
import { TodoModule } from '@/components/todo/TodoModule'
import { FilteredView } from '@/components/layout/FilteredView'
import { SharedNoteEditor } from '@/components/layout/SharedNoteEditor'
import { useTranslation } from '@/hooks/use-translation'

export function MainPanel() {
  const { t } = useTranslation()
  const activeGroupId = useStore((s) => s.activeGroupId)
  const groups = useStore((s) => s.groups)
  const group = groups.find((g) => g.id === activeGroupId)
  const todos = useStore((s) => s.todos)
  const activeItemId = useStore((s) => s.activeItemId)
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

  if (activeTagFilter) {
    return <FilteredView tag={activeTagFilter} />
  }

  if (activeSection === 'shared-notes') {
    return <SharedNoteEditor />
  }

  if (!activeGroupId || !group) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground">
        <NotebookText className="size-8" />
        <p className="text-sm">{t('mainPanel.selectGroup')}</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden animate-in fade-in duration-150">
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3">
        <h1 className="line-clamp-1 min-w-0 flex-1 text-sm font-semibold">{group.name}</h1>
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

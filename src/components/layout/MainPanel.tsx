import { NotebookText } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { NotesSection } from '@/components/editor/NotesSection'
import { TodoModule } from '@/components/todo/TodoModule'
import { TodoViewToggle } from '@/components/todo/TodoViewToggle'
import { FilteredView } from '@/components/layout/FilteredView'
import { ExportDialog } from '@/components/layout/ExportDialog'
import { SharedNotesView } from '@/components/layout/SharedNotesView'

export function MainPanel() {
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

  if (activeSection === 'shared-notes') {
    return <SharedNotesView />
  }

  if (activeTagFilter) {
    return <FilteredView tag={activeTagFilter} />
  }

  if (!activeGroupId || !group) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
        <NotebookText className="size-8" />
        <p className="text-sm">Başlamak için soldan bir grup seçin</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <h1 className="line-clamp-1 text-sm font-semibold">{group.name}</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
            <Button
              variant={activeView === 'notes' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('notes')}
            >
              Notlar
            </Button>
            <Button
              variant={activeView === 'todos' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('todos')}
            >
              Görevler
            </Button>
          </div>
          {activeView === 'todos' && <TodoViewToggle />}
          <ExportDialog />
        </div>
      </div>
      <Separator />
      {activeView === 'notes' ? (
        <NotesSection groupId={group.id} />
      ) : (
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
      )}
    </div>
  )
}

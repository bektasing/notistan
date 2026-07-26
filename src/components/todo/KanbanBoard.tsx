import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'

import type { TodoStatus } from '@/types'
import { useStore } from '@/store/useStore'
import { useNow } from '@/hooks/use-now'
import { KanbanColumn } from '@/components/todo/KanbanColumn'
import { KanbanCardVisual } from '@/components/todo/KanbanCard'
import { TodoDetailSheet } from '@/components/todo/TodoDetailSheet'

interface KanbanBoardProps {
  groupId: string
}

const COLUMNS: { status: TodoStatus; title: string; borderClass: string }[] = [
  { status: 'todo', title: 'Görevler', borderClass: 'border-red-500/30' },
  { status: 'in-progress', title: 'Devam Edenler', borderClass: 'border-yellow-500/30' },
  { status: 'done', title: 'Tamamlananlar', borderClass: 'border-green-500/30' },
]

const STATUS_VALUES: readonly string[] = COLUMNS.map((column) => column.status)

function isColumnId(id: string): id is TodoStatus {
  return STATUS_VALUES.includes(id)
}

export function KanbanBoard({ groupId }: KanbanBoardProps) {
  const allTodos = useStore((s) => s.todos)
  const activeItemId = useStore((s) => s.activeItemId)
  const moveTodoStatus = useStore((s) => s.moveTodoStatus)
  const reorderTodos = useStore((s) => s.reorderTodos)

  const todos = allTodos.filter((todo) => todo.groupId === groupId)
  const now = useNow()

  const [activeId, setActiveId] = useState<string | null>(null)
  const [detailTodoId, setDetailTodoId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

  const activeTodo = todos.find((todo) => todo.id === activeId) ?? null

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over) return
    const activeTodoItem = todos.find((todo) => todo.id === String(active.id))
    if (!activeTodoItem) return

    const overId = String(over.id)
    const overStatus = isColumnId(overId)
      ? overId
      : todos.find((todo) => todo.id === overId)?.status

    if (!overStatus || activeTodoItem.status === overStatus) return
    moveTodoStatus(activeTodoItem.id, overStatus)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = event
    if (!over) return

    const activeIdValue = String(active.id)
    const overId = String(over.id)
    const activeTodoItem = allTodos.find((todo) => todo.id === activeIdValue)
    if (!activeTodoItem) return
    if (isColumnId(overId)) return

    const overTodo = allTodos.find((todo) => todo.id === overId)
    if (!overTodo || overTodo.status !== activeTodoItem.status) return

    const columnIds = allTodos
      .filter(
        (todo) => todo.groupId === groupId && todo.status === activeTodoItem.status,
      )
      .map((todo) => todo.id)
    const oldIndex = columnIds.indexOf(activeIdValue)
    const newIndex = columnIds.indexOf(overId)
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return

    reorderTodos(groupId, activeTodoItem.status, arrayMove(columnIds, oldIndex, newIndex))
  }

  return (
    <div className="flex flex-1 gap-3 overflow-x-auto p-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        {COLUMNS.map((column) => (
          <KanbanColumn
            key={column.status}
            status={column.status}
            title={column.title}
            borderClass={column.borderClass}
            todos={todos.filter((todo) => todo.status === column.status)}
            now={now}
            activeItemId={activeItemId}
            showAddInput={column.status === 'todo'}
            groupId={groupId}
            onOpenDetail={setDetailTodoId}
          />
        ))}
        <DragOverlay>
          {activeTodo ? <KanbanCardVisual todo={activeTodo} now={now} isOverlay /> : null}
        </DragOverlay>
      </DndContext>
      <TodoDetailSheet todoId={detailTodoId} onClose={() => setDetailTodoId(null)} />
    </div>
  )
}

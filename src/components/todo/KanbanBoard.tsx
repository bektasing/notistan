import { useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'

import type { Todo, TodoActions, TodoStatus } from '@/types'
import { useNow } from '@/hooks/use-now'
import { useTranslation } from '@/hooks/use-translation'
import { KanbanColumn } from '@/components/todo/KanbanColumn'
import { KanbanCardVisual } from '@/components/todo/KanbanCard'
import { KanbanMobileTutorial } from '@/components/todo/KanbanMobileTutorial'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface KanbanBoardProps {
  todos: Todo[]
  actions: TodoActions
  activeItemId: string | null
  onOpenDetail: (id: string) => void
}

const COLUMNS: { status: TodoStatus; titleKey: string; borderClass: string }[] = [
  { status: 'todo', titleKey: 'kanban.columnTodo', borderClass: 'border-red-500/30' },
  { status: 'in-progress', titleKey: 'kanban.columnInProgress', borderClass: 'border-yellow-500/30' },
  { status: 'done', titleKey: 'kanban.columnDone', borderClass: 'border-green-500/30' },
]

const STATUS_VALUES: readonly string[] = COLUMNS.map((column) => column.status)

function isColumnId(id: string): id is TodoStatus {
  return STATUS_VALUES.includes(id)
}

export function KanbanBoard({ todos, actions, activeItemId, onOpenDetail }: KanbanBoardProps) {
  const now = useNow()
  const { t } = useTranslation()

  const [activeId, setActiveId] = useState<string | null>(null)
  const [mobileStatus, setMobileStatus] = useState<TodoStatus>('todo')
  const boardScrollerRef = useRef<HTMLDivElement>(null)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
  )

  const activeTodo = todos.find((todo) => todo.id === activeId) ?? null

  const scrollToMobileColumn = (status: TodoStatus) => {
    setMobileStatus(status)
    const column = boardScrollerRef.current?.querySelector<HTMLElement>(
      `[data-kanban-status="${status}"]`,
    )
    column?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }

  const syncMobileStatusToScroll = () => {
    const scroller = boardScrollerRef.current
    if (!scroller || window.matchMedia('(min-width: 768px)').matches) return

    const center = scroller.getBoundingClientRect().left + scroller.clientWidth / 2
    const closestColumn = COLUMNS.map((column) => {
      const element = scroller.querySelector<HTMLElement>(
        `[data-kanban-status="${column.status}"]`,
      )
      if (!element) return { status: column.status, distance: Number.POSITIVE_INFINITY }
      const rect = element.getBoundingClientRect()
      return {
        status: column.status,
        distance: Math.abs(rect.left + rect.width / 2 - center),
      }
    }).sort((a, b) => a.distance - b.distance)[0]

    if (closestColumn && closestColumn.status !== mobileStatus) {
      setMobileStatus(closestColumn.status)
    }
  }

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
    actions.moveTodoStatus(activeTodoItem.id, overStatus)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = event
    if (!over) return

    const activeIdValue = String(active.id)
    const overId = String(over.id)
    const activeTodoItem = todos.find((todo) => todo.id === activeIdValue)
    if (!activeTodoItem) return
    if (isColumnId(overId)) return

    const overTodo = todos.find((todo) => todo.id === overId)
    if (!overTodo || overTodo.status !== activeTodoItem.status) return

    const columnIds = todos
      .filter((todo) => todo.status === activeTodoItem.status)
      .map((todo) => todo.id)
    const oldIndex = columnIds.indexOf(activeIdValue)
    const newIndex = columnIds.indexOf(overId)
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return

    actions.reorderTodos(activeTodoItem.status, arrayMove(columnIds, oldIndex, newIndex))
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <KanbanMobileTutorial />
      <div className="shrink-0 px-3 pt-3 md:hidden">
        <Select
          value={mobileStatus}
          onValueChange={(value) => {
            if (value) scrollToMobileColumn(value as TodoStatus)
          }}
        >
          <SelectTrigger className="w-full" aria-label={t('todoDetail.status')}>
            <SelectValue>
              {() => {
                const column = COLUMNS.find((item) => item.status === mobileStatus)
                const count = todos.filter((todo) => todo.status === mobileStatus).length
                return `${column ? t(column.titleKey) : ''} (${count})`
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {COLUMNS.map((column) => (
                <SelectItem key={column.status} value={column.status}>
                  {t(column.titleKey)} ({todos.filter((todo) => todo.status === column.status).length})
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div
        ref={boardScrollerRef}
        onScroll={syncMobileStatusToScroll}
        className="flex min-h-0 min-w-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth p-3 sm:p-4 md:snap-none"
      >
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
              title={t(column.titleKey)}
              borderClass={column.borderClass}
              todos={todos.filter((todo) => todo.status === column.status)}
              now={now}
              activeItemId={activeItemId}
              showAddInput={column.status === 'todo'}
              actions={actions}
              onOpenDetail={onOpenDetail}
            />
          ))}
          <DragOverlay>
            {activeTodo ? <KanbanCardVisual todo={activeTodo} now={now} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  )
}

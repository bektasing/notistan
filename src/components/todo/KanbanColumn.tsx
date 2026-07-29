import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'

import type { Todo, TodoActions, TodoStatus } from '@/types'
import { useTranslation } from '@/hooks/use-translation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { KanbanCard } from '@/components/todo/KanbanCard'
import { cn } from '@/lib/utils'

interface KanbanColumnProps {
  status: TodoStatus
  title: string
  borderClass: string
  todos: Todo[]
  now: number
  activeItemId: string | null
  showAddInput?: boolean
  actions: TodoActions
  onOpenDetail: (id: string) => void
  className?: string
}

export function KanbanColumn({
  status,
  title,
  borderClass,
  todos,
  now,
  activeItemId,
  showAddInput,
  actions,
  onOpenDetail,
  className,
}: KanbanColumnProps) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const { setNodeRef, isOver } = useDroppable({ id: status })

  const handleAdd = () => {
    const trimmed = text.trim()
    if (!trimmed) return
    actions.addTodo(trimmed)
    setText('')
  }

  return (
    <div
      className={cn(
        'flex w-full min-w-0 shrink-0 flex-col rounded-xl border-2 bg-muted/10 md:w-80 md:min-w-80',
        borderClass,
        className,
      )}
    >
      <div className="flex items-center justify-between px-3 py-2.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {todos.length}
        </span>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div
          ref={setNodeRef}
          className={cn(
            'flex min-h-24 flex-col gap-2 p-2 transition-colors',
            isOver && 'bg-muted/40',
          )}
        >
          <SortableContext
            items={todos.map((todo) => todo.id)}
            strategy={verticalListSortingStrategy}
          >
            {todos.map((todo) => (
              <KanbanCard
                key={todo.id}
                todo={todo}
                now={now}
                isActive={todo.id === activeItemId}
                onDelete={() => actions.deleteTodo(todo.id)}
                onOpenDetail={() => onOpenDetail(todo.id)}
              />
            ))}
          </SortableContext>
          {todos.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              {t('kanban.noTasks')}
            </p>
          )}
        </div>
      </ScrollArea>
      {showAddInput && (
        <div className="flex items-center gap-1.5 border-t border-border/50 p-2">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAdd()
              }
            }}
            placeholder={t('kanban.addTaskPlaceholder')}
            className="text-xs sm:h-8"
          />
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label={t('kanban.addTaskAria')}
            onClick={handleAdd}
          >
            <Plus />
          </Button>
        </div>
      )}
    </div>
  )
}

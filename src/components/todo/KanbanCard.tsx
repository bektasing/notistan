import { forwardRef, type HTMLAttributes } from 'react'
import { Clock, Trash2 } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import type { Todo } from '@/types'
import { useTranslation } from '@/hooks/use-translation'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

const TIMEOUT_MS = 48 * 60 * 60 * 1000

interface KanbanCardVisualProps extends HTMLAttributes<HTMLDivElement> {
  todo: Todo
  now?: number
  isActive?: boolean
  isDragging?: boolean
  isOverlay?: boolean
  onDelete?: () => void
  onOpenDetail?: () => void
}

export const KanbanCardVisual = forwardRef<HTMLDivElement, KanbanCardVisualProps>(
  (
    {
      todo,
      now = Date.now(),
      isActive,
      isDragging,
      isOverlay,
      onDelete,
      onOpenDetail,
      className,
      ...rest
    },
    ref,
  ) => {
    const { t } = useTranslation()
    const subtasks = todo.subtasks ?? []
    const completedCount = subtasks.filter((subtask) => subtask.isCompleted).length
    const progress =
      subtasks.length > 0 ? Math.round((completedCount / subtasks.length) * 100) : 0
    const isTimedOut =
      todo.status === 'in-progress' &&
      todo.startedAt != null &&
      now - todo.startedAt > TIMEOUT_MS

    return (
      <div
        ref={ref}
        id={todo.id}
        {...rest}
        onClick={() => onOpenDetail?.()}
        className={cn(
          'group flex cursor-grab flex-col gap-2 overflow-hidden rounded-lg border border-border bg-card p-3 text-sm shadow-sm transition-colors hover:border-foreground/20 active:cursor-grabbing',
          isDragging && 'opacity-40',
          isOverlay && 'rotate-2 shadow-lg',
          isActive && 'ring-1 ring-accent',
          isTimedOut && 'animate-pulse border-destructive/60 ring-1 ring-destructive/50',
          className,
        )}
      >
        {todo.coverImage && (
          <img
            src={todo.coverImage}
            alt=""
            className="-mx-3 -mt-3 h-28 w-[calc(100%+1.5rem)] object-cover"
          />
        )}
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-3 flex-1 font-medium">{todo.text}</p>
          {onDelete && (
            <button
              type="button"
              aria-label={t('kanbanCard.deleteAria')}
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-auto sm:p-1 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </div>
        {todo.tags && todo.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {todo.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px]">
                {tag}
              </Badge>
            ))}
          </div>
        )}
        {subtasks.length > 0 && (
          <div className="flex flex-col gap-1">
            <Progress value={progress} className="h-1.5" />
            <span className="text-xs text-muted-foreground">
              {t('kanbanCard.subtasksCount', { completed: completedCount, total: subtasks.length })}
            </span>
          </div>
        )}
        {isTimedOut && (
          <Badge variant="destructive" className="w-fit gap-1">
            <Clock className="size-3" />
            {t('kanbanCard.timedOut')}
          </Badge>
        )}
      </div>
    )
  },
)
KanbanCardVisual.displayName = 'KanbanCardVisual'

interface KanbanCardProps {
  todo: Todo
  now: number
  isActive: boolean
  onDelete: () => void
  onOpenDetail: () => void
}

export function KanbanCard({ todo, now, isActive, onDelete, onOpenDetail }: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: todo.id })

  return (
    <KanbanCardVisual
      ref={setNodeRef}
      todo={todo}
      now={now}
      isActive={isActive}
      isDragging={isDragging}
      onDelete={onDelete}
      onOpenDetail={onOpenDetail}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
    />
  )
}

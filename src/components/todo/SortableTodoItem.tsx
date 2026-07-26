import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Tag as TagIcon, Trash2, X } from 'lucide-react'

import type { Todo } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface SortableTodoItemProps {
  todo: Todo
  isActive: boolean
  onToggle: () => void
  onDelete: () => void
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
  itemRef: (el: HTMLDivElement | null) => void
}

export function SortableTodoItem({
  todo,
  isActive,
  onToggle,
  onDelete,
  onAddTag,
  onRemoveTag,
  itemRef,
}: SortableTodoItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: todo.id })
  const [addingTag, setAddingTag] = useState(false)
  const [tagValue, setTagValue] = useState('')
  const tags = todo.tags ?? []

  const handleAddTag = () => {
    const trimmed = tagValue.trim()
    if (trimmed) onAddTag(trimmed)
    setTagValue('')
  }

  return (
    <div
      ref={(el) => {
        setNodeRef(el)
        itemRef(el)
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group flex flex-col gap-1 rounded-lg px-1 py-2 transition-colors hover:bg-muted',
        isActive && 'bg-accent/10 ring-1 ring-accent',
        isDragging && 'z-10 bg-muted opacity-70',
      )}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Sürükleyerek sırala"
          className="cursor-grab touch-none rounded-md p-1 text-muted-foreground opacity-0 group-hover:opacity-100 active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-3.5" />
        </button>
        <Checkbox
          checked={todo.isCompleted}
          onCheckedChange={onToggle}
          aria-label={todo.text}
        />
        <span
          className={cn(
            'flex-1 text-sm',
            todo.isCompleted && 'text-muted-foreground line-through',
          )}
        >
          {todo.text}
        </span>
        {tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="text-[10px]">
            {tag}
          </Badge>
        ))}
        <button
          type="button"
          aria-label="Etiket ekle"
          onClick={() => setAddingTag((v) => !v)}
          className="rounded-md p-1 opacity-0 hover:bg-muted-foreground/10 group-hover:opacity-100"
        >
          <TagIcon className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Görevi sil"
          onClick={onDelete}
          className="rounded-md p-1 opacity-0 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
      {addingTag && (
        <div className="ml-9 flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1 text-[10px]">
              {tag}
              <button
                type="button"
                aria-label={`${tag} etiketini kaldır`}
                onClick={() => onRemoveTag(tag)}
                className="rounded-full p-0.5 hover:bg-foreground/10"
              >
                <X className="size-2.5" />
              </button>
            </Badge>
          ))}
          <Input
            autoFocus
            value={tagValue}
            onChange={(e) => setTagValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddTag()
              }
              if (e.key === 'Escape') {
                setAddingTag(false)
              }
            }}
            placeholder="Etiket ekle..."
            className="h-6 w-28 text-xs"
          />
        </div>
      )}
    </div>
  )
}

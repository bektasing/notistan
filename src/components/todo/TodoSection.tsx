import { useEffect, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface TodoSectionProps {
  groupId: string
}

export function TodoSection({ groupId }: TodoSectionProps) {
  const allTodos = useStore((s) => s.todos)
  const activeItemId = useStore((s) => s.activeItemId)
  const addTodo = useStore((s) => s.addTodo)
  const toggleTodo = useStore((s) => s.toggleTodo)
  const deleteTodo = useStore((s) => s.deleteTodo)

  const [text, setText] = useState('')
  const itemRefs = useRef(new Map<string, HTMLDivElement>())

  const todos = allTodos.filter((t) => t.groupId === groupId)
  const sorted = [...todos].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1
    return a.createdAt - b.createdAt
  })

  useEffect(() => {
    if (!activeItemId) return
    itemRefs.current
      .get(activeItemId)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [activeItemId])

  const handleAdd = () => {
    const trimmed = text.trim()
    if (!trimmed) return
    addTodo(groupId, trimmed)
    setText('')
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <ScrollArea className="flex-1">
        <div className="mx-auto flex max-w-xl flex-col gap-0.5 p-4">
          {sorted.map((todo) => (
            <div
              key={todo.id}
              ref={(el) => {
                if (el) itemRefs.current.set(todo.id, el)
                else itemRefs.current.delete(todo.id)
              }}
              className={cn(
                'group flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted',
                todo.id === activeItemId && 'bg-accent/10 ring-1 ring-accent',
              )}
            >
              <Checkbox
                checked={todo.isCompleted}
                onCheckedChange={() => toggleTodo(todo.id)}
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
              <button
                type="button"
                aria-label="Görevi sil"
                onClick={() => deleteTodo(todo.id)}
                className="rounded-md p-1 opacity-0 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
          {sorted.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              Henüz görev yok
            </p>
          )}
        </div>
      </ScrollArea>
      <Separator />
      <div className="flex items-center gap-2 p-3">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleAdd()
            }
          }}
          placeholder="Yeni görev ekle..."
        />
        <Button
          variant="secondary"
          size="icon"
          aria-label="Görev ekle"
          onClick={handleAdd}
        >
          <Plus />
        </Button>
      </div>
    </div>
  )
}

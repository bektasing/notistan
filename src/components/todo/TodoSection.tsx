import { useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'

import { useStore } from '@/store/useStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { SortableTodoItem } from '@/components/todo/SortableTodoItem'

interface TodoSectionProps {
  groupId: string
}

export function TodoSection({ groupId }: TodoSectionProps) {
  const allTodos = useStore((s) => s.todos)
  const activeItemId = useStore((s) => s.activeItemId)
  const addTodo = useStore((s) => s.addTodo)
  const toggleTodo = useStore((s) => s.toggleTodo)
  const deleteTodo = useStore((s) => s.deleteTodo)
  const reorderTodos = useStore((s) => s.reorderTodos)
  const addTodoTag = useStore((s) => s.addTodoTag)
  const removeTodoTag = useStore((s) => s.removeTodoTag)

  const [text, setText] = useState('')
  const itemRefs = useRef(new Map<string, HTMLDivElement>())

  const todos = allTodos.filter((t) => t.groupId === groupId)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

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

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const ids = todos.map((t) => t.id)
    const oldIndex = ids.indexOf(String(active.id))
    const newIndex = ids.indexOf(String(over.id))
    if (oldIndex === -1 || newIndex === -1) return
    reorderTodos(groupId, arrayMove(ids, oldIndex, newIndex))
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-xl p-4">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={todos.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-0.5">
                {todos.map((todo) => (
                  <SortableTodoItem
                    key={todo.id}
                    todo={todo}
                    isActive={todo.id === activeItemId}
                    onToggle={() => toggleTodo(todo.id)}
                    onDelete={() => deleteTodo(todo.id)}
                    onAddTag={(tag) => addTodoTag(todo.id, tag)}
                    onRemoveTag={(tag) => removeTodoTag(todo.id, tag)}
                    itemRef={(el) => {
                      if (el) itemRefs.current.set(todo.id, el)
                      else itemRefs.current.delete(todo.id)
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          {todos.length === 0 && (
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

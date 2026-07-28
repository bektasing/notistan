import { useState } from 'react'

import type { Todo, TodoActions } from '@/types'
import { useUIStore } from '@/store/useUIStore'
import { KanbanBoard } from '@/components/todo/KanbanBoard'
import { TodoTable } from '@/components/todo/TodoTable'
import { TodoDetailSheet } from '@/components/todo/TodoDetailSheet'

interface TodoModuleProps {
  todos: Todo[]
  actions: TodoActions
  activeItemId?: string | null
}

export function TodoModule({ todos, actions, activeItemId = null }: TodoModuleProps) {
  const todoViewMode = useUIStore((s) => s.todoViewMode)
  const [detailTodoId, setDetailTodoId] = useState<string | null>(null)
  const detailTodo = todos.find((todo) => todo.id === detailTodoId) ?? null

  return (
    <>
      {todoViewMode === 'kanban' ? (
        <KanbanBoard
          todos={todos}
          actions={actions}
          activeItemId={activeItemId}
          onOpenDetail={setDetailTodoId}
        />
      ) : (
        <TodoTable todos={todos} onOpenDetail={setDetailTodoId} />
      )}
      <TodoDetailSheet todo={detailTodo} onClose={() => setDetailTodoId(null)} actions={actions} />
    </>
  )
}

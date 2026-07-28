import { useState } from 'react'

import type { Todo, TodoActions } from '@/types'
import { KanbanBoard } from '@/components/todo/KanbanBoard'
import { TodoDetailSheet } from '@/components/todo/TodoDetailSheet'

interface TodoModuleProps {
  todos: Todo[]
  actions: TodoActions
  activeItemId?: string | null
}

export function TodoModule({ todos, actions, activeItemId = null }: TodoModuleProps) {
  const [detailTodoId, setDetailTodoId] = useState<string | null>(null)
  const detailTodo = todos.find((todo) => todo.id === detailTodoId) ?? null

  return (
    <>
      <KanbanBoard
        todos={todos}
        actions={actions}
        activeItemId={activeItemId}
        onOpenDetail={setDetailTodoId}
      />
      <TodoDetailSheet todo={detailTodo} onClose={() => setDetailTodoId(null)} actions={actions} />
    </>
  )
}

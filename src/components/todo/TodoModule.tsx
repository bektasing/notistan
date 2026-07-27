import { useState } from 'react'

import { useUIStore } from '@/store/useUIStore'
import { KanbanBoard } from '@/components/todo/KanbanBoard'
import { TodoTable } from '@/components/todo/TodoTable'
import { TodoDetailSheet } from '@/components/todo/TodoDetailSheet'

interface TodoModuleProps {
  groupId: string
}

export function TodoModule({ groupId }: TodoModuleProps) {
  const todoViewMode = useUIStore((s) => s.todoViewMode)
  const [detailTodoId, setDetailTodoId] = useState<string | null>(null)

  return (
    <>
      {todoViewMode === 'kanban' ? (
        <KanbanBoard groupId={groupId} onOpenDetail={setDetailTodoId} />
      ) : (
        <TodoTable groupId={groupId} onOpenDetail={setDetailTodoId} />
      )}
      <TodoDetailSheet todoId={detailTodoId} onClose={() => setDetailTodoId(null)} />
    </>
  )
}

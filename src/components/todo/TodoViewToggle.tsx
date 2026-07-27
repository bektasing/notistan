import { Kanban, Table2 } from 'lucide-react'

import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'

export function TodoViewToggle() {
  const todoViewMode = useUIStore((s) => s.todoViewMode)
  const setTodoViewMode = useUIStore((s) => s.setTodoViewMode)

  return (
    <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
      <Button
        variant={todoViewMode === 'kanban' ? 'default' : 'ghost'}
        size="icon-sm"
        aria-label="Kanban görünümü"
        title="Kanban görünümü"
        onClick={() => setTodoViewMode('kanban')}
      >
        <Kanban />
      </Button>
      <Button
        variant={todoViewMode === 'table' ? 'default' : 'ghost'}
        size="icon-sm"
        aria-label="Tablo görünümü"
        title="Tablo görünümü"
        onClick={() => setTodoViewMode('table')}
      >
        <Table2 />
      </Button>
    </div>
  )
}

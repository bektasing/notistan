import { NotebookText } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { NotesSection } from '@/components/editor/NotesSection'
import { TodoModule } from '@/components/todo/TodoModule'
import { TodoViewToggle } from '@/components/todo/TodoViewToggle'
import { FilteredView } from '@/components/layout/FilteredView'
import { ExportDialog } from '@/components/layout/ExportDialog'

export function MainPanel() {
  const activeGroupId = useStore((s) => s.activeGroupId)
  const groups = useStore((s) => s.groups)
  const group = groups.find((g) => g.id === activeGroupId)
  const activeView = useUIStore((s) => s.activeView)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const activeTagFilter = useUIStore((s) => s.activeTagFilter)

  if (activeTagFilter) {
    return <FilteredView tag={activeTagFilter} />
  }

  if (!activeGroupId || !group) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
        <NotebookText className="size-8" />
        <p className="text-sm">Başlamak için soldan bir grup seçin</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <h1 className="line-clamp-1 text-sm font-semibold">{group.name}</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
            <Button
              variant={activeView === 'notes' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('notes')}
            >
              Notlar
            </Button>
            <Button
              variant={activeView === 'todos' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveView('todos')}
            >
              Görevler
            </Button>
          </div>
          {activeView === 'todos' && <TodoViewToggle />}
          <ExportDialog />
        </div>
      </div>
      <Separator />
      {activeView === 'notes' ? (
        <NotesSection groupId={group.id} />
      ) : (
        <TodoModule groupId={group.id} />
      )}
    </div>
  )
}

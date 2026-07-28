import { useState } from 'react'
import {
  Folder,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Tag as TagIcon,
  Trash2,
  Users2,
} from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SettingsDialog } from '@/components/layout/SettingsDialog'
import { CloudSyncDialog } from '@/components/layout/CloudSyncDialog'
import { APP_VERSION } from '@/lib/version'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const groups = useStore((s) => s.groups)
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const activeGroupId = useStore((s) => s.activeGroupId)
  const addGroup = useStore((s) => s.addGroup)
  const deleteGroup = useStore((s) => s.deleteGroup)
  const setActiveGroup = useStore((s) => s.setActiveGroup)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const activeTagFilter = useUIStore((s) => s.activeTagFilter)
  const setActiveTagFilter = useUIStore((s) => s.setActiveTagFilter)
  const activeSection = useUIStore((s) => s.activeSection)
  const setActiveSection = useUIStore((s) => s.setActiveSection)
  const isSidebarCollapsed = useUIStore((s) => s.isSidebarCollapsed)
  const toggleSidebarCollapsed = useUIStore((s) => s.toggleSidebarCollapsed)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState('')

  const allTags = Array.from(
    new Set([
      ...notes.flatMap((note) => note.tags ?? []),
      ...todos.flatMap((todo) => todo.tags ?? []),
    ]),
  ).sort((a, b) => a.localeCompare(b))

  const handleSelect = (groupId: string) => {
    setActiveSection('groups')
    setActiveGroup(groupId)
    setActiveView('notes')
    setActiveTagFilter(null)
  }

  const handleToggleFilter = (tag: string) => {
    setActiveTagFilter(activeTagFilter === tag ? null : tag)
  }

  const handleCreate = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    addGroup(trimmed)
    setName('')
    setDialogOpen(false)
  }

  return (
    <div
      className={cn(
        'flex shrink-0 flex-col border-r border-border bg-muted/20 transition-[width] duration-200',
        isSidebarCollapsed ? 'w-16' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex items-center py-3',
          isSidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        {!isSidebarCollapsed && <h2 className="text-sm font-semibold">Notistan</h2>}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={isSidebarCollapsed ? 'Paneli genişlet' : 'Paneli daralt'}
          title={isSidebarCollapsed ? 'Paneli genişlet' : 'Paneli daralt'}
          onClick={toggleSidebarCollapsed}
        >
          {isSidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
      <Separator />
      <div className="p-2">
        <button
          type="button"
          onClick={() => setActiveSection('shared-notes')}
          title="Ortak Notlar"
          className={cn(
            'flex w-full cursor-pointer items-center rounded-lg py-2 text-sm transition-colors hover:bg-muted',
            isSidebarCollapsed ? 'justify-center px-2' : 'gap-2 px-2.5',
            activeSection === 'shared-notes' && 'bg-muted font-medium',
          )}
        >
          <Users2 className="size-4 shrink-0 text-muted-foreground" />
          {!isSidebarCollapsed && <span className="flex-1 text-left">Ortak Notlar</span>}
        </button>
      </div>
      <Separator />
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-0.5 p-2">
          {groups.map((group) => (
            <div
              key={group.id}
              role="button"
              tabIndex={0}
              title={group.name}
              onClick={() => handleSelect(group.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleSelect(group.id)
                }
              }}
              className={cn(
                'group flex cursor-pointer items-center rounded-lg py-2 text-sm transition-colors hover:bg-muted',
                isSidebarCollapsed ? 'justify-center px-2' : 'gap-2 px-2.5',
                activeSection === 'groups' && group.id === activeGroupId && 'bg-muted font-medium',
              )}
            >
              <Folder className="size-4 shrink-0 text-muted-foreground" />
              {!isSidebarCollapsed && (
                <>
                  <span className="line-clamp-1 flex-1 text-left">{group.name}</span>
                  <button
                    type="button"
                    aria-label="Grubu sil"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (
                        window.confirm(
                          'Bu grup ve içindeki tüm not ile görevler silinsin mi?',
                        )
                      ) {
                        deleteGroup(group.id)
                      }
                    }}
                    className="rounded-md p-1 opacity-0 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </>
              )}
            </div>
          ))}
          {!isSidebarCollapsed && groups.length === 0 && (
            <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
              Henüz grup yok
            </p>
          )}
        </div>
        {!isSidebarCollapsed && allTags.length > 0 && (
          <>
            <Separator />
            <div className="px-4 py-2">
              <span className="text-xs font-medium text-muted-foreground">
                Filtreler
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 px-3 pb-3">
              {allTags.map((tag) => (
                <Badge
                  key={tag}
                  variant={activeTagFilter === tag ? 'default' : 'secondary'}
                  render={
                    <button type="button" onClick={() => handleToggleFilter(tag)} />
                  }
                  className="cursor-pointer gap-1"
                >
                  <TagIcon className="size-3" />
                  {tag}
                </Badge>
              ))}
            </div>
          </>
        )}
      </ScrollArea>
      <Separator />
      <div className="flex flex-col gap-1 p-2">
        <Button
          variant="ghost"
          className={cn('w-full', isSidebarCollapsed ? 'justify-center px-0' : 'justify-start')}
          aria-label="Yeni Grup Ekle"
          title="Yeni Grup Ekle"
          onClick={() => setDialogOpen(true)}
        >
          <Plus data-icon={isSidebarCollapsed ? undefined : 'inline-start'} />
          {!isSidebarCollapsed && 'Yeni Grup Ekle'}
        </Button>
        <Separator className="my-1" />
        <CloudSyncDialog iconOnly={isSidebarCollapsed} />
        <SettingsDialog iconOnly={isSidebarCollapsed} />
        {!isSidebarCollapsed && (
          <p className="px-2.5 pt-1 text-center text-xs text-muted-foreground">
            Notistan v{APP_VERSION}
          </p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yeni Grup</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleCreate()
              }
            }}
            placeholder="Grup adı"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              İptal
            </Button>
            <Button onClick={handleCreate}>Oluştur</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

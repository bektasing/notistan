import { useEffect, useState, type MouseEvent } from 'react'
import {
  ChevronRight,
  FileText,
  Folder,
  LoaderCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Tag as TagIcon,
  Trash2,
  Users2,
} from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { useAuthStore } from '@/store/useAuthStore'
import { useSharedNotesStore } from '@/store/useSharedNotesStore'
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
import { useTranslation } from '@/hooks/use-translation'
import { APP_VERSION } from '@/lib/version'
import { cn } from '@/lib/utils'

export function Sidebar() {
  const { t } = useTranslation()
  const groups = useStore((s) => s.groups)
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const activeGroupId = useStore((s) => s.activeGroupId)
  const activeItemId = useStore((s) => s.activeItemId)
  const addGroup = useStore((s) => s.addGroup)
  const deleteGroup = useStore((s) => s.deleteGroup)
  const setActiveGroup = useStore((s) => s.setActiveGroup)
  const setActiveItem = useStore((s) => s.setActiveItem)
  const addNote = useStore((s) => s.addNote)
  const deleteNote = useStore((s) => s.deleteNote)
  const activeView = useUIStore((s) => s.activeView)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const activeTagFilter = useUIStore((s) => s.activeTagFilter)
  const setActiveTagFilter = useUIStore((s) => s.setActiveTagFilter)
  const activeSection = useUIStore((s) => s.activeSection)
  const setActiveSection = useUIStore((s) => s.setActiveSection)
  const isSidebarCollapsed = useUIStore((s) => s.isSidebarCollapsed)
  const toggleSidebarCollapsed = useUIStore((s) => s.toggleSidebarCollapsed)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)

  const session = useAuthStore((s) => s.session)

  const sharedNotes = useSharedNotesStore((s) => s.notes)
  const sharedNotesLoading = useSharedNotesStore((s) => s.loading)
  const activeSharedNoteId = useSharedNotesStore((s) => s.activeNoteId)
  const fetchSharedNotes = useSharedNotesStore((s) => s.fetchNotes)
  const createSharedNote = useSharedNotesStore((s) => s.createNote)
  const selectSharedNote = useSharedNotesStore((s) => s.selectNote)
  const deleteSharedNote = useSharedNotesStore((s) => s.deleteNote)
  const resetSharedNotes = useSharedNotesStore((s) => s.reset)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState('')
  const [expandedGroupIds, setExpandedGroupIds] = useState<Set<string>>(new Set())
  const [sharedExpanded, setSharedExpanded] = useState(false)

  useEffect(() => {
    if (session) {
      void fetchSharedNotes()
    } else {
      resetSharedNotes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch only when the signed-in user changes
  }, [session?.user.id])

  const allTags = Array.from(
    new Set([
      ...notes.flatMap((note) => note.tags ?? []),
      ...todos.flatMap((todo) => todo.tags ?? []),
    ]),
  ).sort((a, b) => a.localeCompare(b))

  const expandGroup = (groupId: string) => {
    setExpandedGroupIds((prev) => new Set(prev).add(groupId))
  }

  const handleToggleExpand = (groupId: string, e: MouseEvent) => {
    e.stopPropagation()
    setExpandedGroupIds((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }
      return next
    })
  }

  const handleSelectGroup = (groupId: string) => {
    setActiveSection('groups')
    setActiveGroup(groupId)
    setActiveView('notes')
    setActiveTagFilter(null)
    expandGroup(groupId)
  }

  const handleSelectNote = (groupId: string, noteId: string) => {
    setActiveSection('groups')
    if (activeGroupId !== groupId) {
      setActiveGroup(groupId)
    }
    setActiveItem(noteId)
    setActiveView('notes')
    setActiveTagFilter(null)
    expandGroup(groupId)
  }

  const handleAddNote = (groupId: string, e: MouseEvent) => {
    e.stopPropagation()
    addNote(groupId, t('sidebar.newNoteTitle'))
    const created = useStore.getState().notes.filter((n) => n.groupId === groupId).at(-1)
    if (created) handleSelectNote(groupId, created.id)
    else expandGroup(groupId)
  }

  const handleSelectSharedSection = () => {
    setActiveSection('shared-notes')
    setSharedExpanded(true)
  }

  const handleSelectSharedNote = (id: string) => {
    setActiveSection('shared-notes')
    selectSharedNote(id)
    setSharedExpanded(true)
  }

  const handleAddSharedNote = (e: MouseEvent) => {
    e.stopPropagation()
    if (!session) {
      setAuthScreenOpen(true)
      return
    }
    setActiveSection('shared-notes')
    setSharedExpanded(true)
    void createSharedNote(session.user.id, t('sidebar.untitledSharedNote'))
  }

  const handleDeleteSharedNote = (id: string, e: MouseEvent) => {
    e.stopPropagation()
    if (window.confirm(t('sidebar.deleteSharedNoteConfirm'))) {
      void deleteSharedNote(id)
    }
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
        'flex shrink-0 flex-col border-r border-border bg-muted/20 transition-[width] duration-200 ease-in-out',
        isSidebarCollapsed ? 'w-16' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex items-center py-3',
          isSidebarCollapsed ? 'justify-between px-1.5' : 'justify-between px-4',
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <img src="/notistan-logo.png" alt="" className="size-6 shrink-0 object-contain" />
          {!isSidebarCollapsed && <h2 className="truncate text-sm font-semibold">Notistan</h2>}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={isSidebarCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
          title={isSidebarCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
          onClick={toggleSidebarCollapsed}
        >
          {isSidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
      <Separator />
      <div className="p-2">
        <div
          role="button"
          tabIndex={0}
          title={t('sidebar.sharedNotes')}
          onClick={handleSelectSharedSection}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleSelectSharedSection()
            }
          }}
          className={cn(
            'group flex cursor-pointer items-center rounded-lg py-2 text-sm transition-colors hover:bg-muted',
            isSidebarCollapsed ? 'justify-center px-2' : 'gap-1 px-1.5',
            activeSection === 'shared-notes' && !activeSharedNoteId && 'bg-muted font-medium',
          )}
        >
          {!isSidebarCollapsed && (
            <button
              type="button"
              aria-label={
                sharedExpanded ? t('sidebar.collapseSharedNotes') : t('sidebar.expandSharedNotes')
              }
              onClick={(e) => {
                e.stopPropagation()
                setSharedExpanded((v) => !v)
              }}
              className="shrink-0 rounded-md p-0.5 text-muted-foreground hover:bg-muted"
            >
              <ChevronRight
                className={cn('size-3.5 transition-transform', sharedExpanded && 'rotate-90')}
              />
            </button>
          )}
          <Users2 className="size-4 shrink-0 text-muted-foreground" />
          {!isSidebarCollapsed && (
            <>
              <span className="flex-1 text-left">{t('sidebar.sharedNotes')}</span>
              <button
                type="button"
                aria-label={t('sidebar.addSharedNote')}
                onClick={handleAddSharedNote}
                className="shrink-0 rounded-md p-1 opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"
              >
                <Plus className="size-3.5" />
              </button>
            </>
          )}
        </div>

        {!isSidebarCollapsed && sharedExpanded && (
          <div className="flex flex-col gap-0.5 py-0.5 pl-6 animate-in fade-in slide-in-from-top-1 duration-150">
            {!session && (
              <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
                {t('sidebar.signInToSeeShared')}
              </p>
            )}
            {session && sharedNotesLoading && (
              <div className="flex items-center justify-center py-2 text-muted-foreground">
                <LoaderCircle className="size-3.5 animate-spin" />
              </div>
            )}
            {session && !sharedNotesLoading && sharedNotes.length === 0 && (
              <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
                {t('sidebar.noSharedNotes')}
              </p>
            )}
            {sharedNotes.map((note) => (
              <div
                key={note.id}
                role="button"
                tabIndex={0}
                title={note.title || t('sidebar.untitledSharedNote')}
                onClick={() => handleSelectSharedNote(note.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleSelectSharedNote(note.id)
                  }
                }}
                className={cn(
                  'group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
                  note.id === activeSharedNoteId &&
                    activeSection === 'shared-notes' &&
                    'bg-muted font-medium',
                )}
              >
                <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="line-clamp-1 flex-1 text-left">
                  {note.title || t('sidebar.untitledSharedNote')}
                </span>
                {session && note.ownerId === session.user.id && (
                  <button
                    type="button"
                    aria-label={t('sidebar.deleteNote')}
                    onClick={(e) => handleDeleteSharedNote(note.id, e)}
                    className="shrink-0 rounded-md p-1 opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="size-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <Separator />
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-0.5 p-2">
          {groups.map((group) => {
            const isExpanded = expandedGroupIds.has(group.id)
            const isActiveGroup = activeSection === 'groups' && group.id === activeGroupId
            const groupNotes = notes
              .filter((n) => n.groupId === group.id)
              .sort((a, b) => b.updatedAt - a.updatedAt)

            return (
              <div key={group.id}>
                <div
                  role="button"
                  tabIndex={0}
                  title={group.name}
                  onClick={() => handleSelectGroup(group.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleSelectGroup(group.id)
                    }
                  }}
                  className={cn(
                    'group flex cursor-pointer items-center rounded-lg py-2 text-sm transition-colors hover:bg-muted',
                    isSidebarCollapsed ? 'justify-center px-2' : 'gap-1 px-1.5',
                    isActiveGroup && (activeView === 'todos' || !activeItemId) && 'bg-muted font-medium',
                  )}
                >
                  {!isSidebarCollapsed && (
                    <button
                      type="button"
                      aria-label={isExpanded ? t('sidebar.collapseGroup') : t('sidebar.expandGroup')}
                      onClick={(e) => handleToggleExpand(group.id, e)}
                      className="shrink-0 rounded-md p-0.5 text-muted-foreground hover:bg-muted"
                    >
                      <ChevronRight
                        className={cn('size-3.5 transition-transform', isExpanded && 'rotate-90')}
                      />
                    </button>
                  )}
                  <Folder className="size-4 shrink-0 text-muted-foreground" />
                  {!isSidebarCollapsed && (
                    <>
                      <span className="line-clamp-1 flex-1 text-left">{group.name}</span>
                      <button
                        type="button"
                        aria-label={t('sidebar.addNoteToGroup')}
                        onClick={(e) => handleAddNote(group.id, e)}
                        className="shrink-0 rounded-md p-1 opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"
                      >
                        <Plus className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('sidebar.deleteGroup')}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (window.confirm(t('sidebar.deleteGroupConfirm'))) {
                            deleteGroup(group.id)
                          }
                        }}
                        className="shrink-0 rounded-md p-1 opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </>
                  )}
                </div>

                {!isSidebarCollapsed && isExpanded && (
                  <div className="flex flex-col gap-0.5 py-0.5 pl-6 animate-in fade-in slide-in-from-top-1 duration-150">
                    {groupNotes.map((note) => (
                      <div
                        key={note.id}
                        role="button"
                        tabIndex={0}
                        title={note.title || t('sidebar.untitledNote')}
                        onClick={() => handleSelectNote(group.id, note.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleSelectNote(group.id, note.id)
                          }
                        }}
                        className={cn(
                          'group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
                          note.id === activeItemId && activeView === 'notes' && 'bg-muted font-medium',
                        )}
                      >
                        <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="line-clamp-1 flex-1 text-left">
                          {note.title || t('sidebar.untitledNote')}
                        </span>
                        <button
                          type="button"
                          aria-label={t('sidebar.deleteNote')}
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteNote(note.id)
                          }}
                          className="shrink-0 rounded-md p-1 opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    ))}
                    {groupNotes.length === 0 && (
                      <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
                        {t('sidebar.noNotes')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
          {!isSidebarCollapsed && groups.length === 0 && (
            <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
              {t('sidebar.noGroups')}
            </p>
          )}
        </div>
        {!isSidebarCollapsed && allTags.length > 0 && (
          <>
            <Separator />
            <div className="px-4 py-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t('sidebar.filters')}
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
          aria-label={t('sidebar.addGroup')}
          title={t('sidebar.addGroup')}
          onClick={() => setDialogOpen(true)}
        >
          <Plus data-icon={isSidebarCollapsed ? undefined : 'inline-start'} />
          {!isSidebarCollapsed && t('sidebar.addGroup')}
        </Button>
        <Separator className="my-1" />
        <SettingsDialog iconOnly={isSidebarCollapsed} />
        {!isSidebarCollapsed && (
          <p className="px-2.5 pt-1 text-center text-xs text-muted-foreground">
            {t('sidebar.version', { version: APP_VERSION })}
          </p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('sidebar.newGroupTitle')}</DialogTitle>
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
            placeholder={t('sidebar.groupNamePlaceholder')}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleCreate}>{t('common.create')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

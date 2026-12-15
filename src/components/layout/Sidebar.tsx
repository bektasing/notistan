import { useEffect, useState, type MouseEvent } from 'react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronRight,
  FileText,
  FolderInput,
  FolderLock,
  LoaderCircle,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Settings2,
  SquarePen,
  Tag as TagIcon,
  Trash2,
  Users2,
} from 'lucide-react'

import type { Group, Note } from '@/types'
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
import { ConfirmDialog } from '@/components/layout/ConfirmDialog'
import { NoteSearchDialog } from '@/components/layout/NoteSearchDialog'
import { SharedNoteSettingsDialog } from '@/components/layout/SharedNoteSettingsDialog'
import { SharedInvitationsDialog } from '@/components/layout/SharedInvitationsDialog'
import { SidebarFolderItem } from '@/components/layout/SidebarFolderItem'
import { SidebarNoteRow } from '@/components/layout/SidebarNoteRow'
import type { ActionMenuItem } from '@/components/layout/ActionMenu'
import {
  FOLDER_COLORS,
  FOLDER_ICONS,
  getFolderIcon,
  getFolderIconColorClass,
} from '@/lib/folder-appearance'
import { useTranslation } from '@/hooks/use-translation'
import { APP_VERSION } from '@/lib/version'
import { cn } from '@/lib/utils'

interface SidebarProps {
  mobile?: boolean
  onNavigate?: () => void
}

export function Sidebar({ mobile = false, onNavigate }: SidebarProps) {
  const { t } = useTranslation()
  const groups = useStore((s) => s.groups)
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const activeGroupId = useStore((s) => s.activeGroupId)
  const activeItemId = useStore((s) => s.activeItemId)
  const addGroup = useStore((s) => s.addGroup)
  const renameGroup = useStore((s) => s.renameGroup)
  const updateGroupAppearance = useStore((s) => s.updateGroupAppearance)
  const reorderGroups = useStore((s) => s.reorderGroups)
  const togglePinGroup = useStore((s) => s.togglePinGroup)
  const deleteGroup = useStore((s) => s.deleteGroup)
  const setActiveGroup = useStore((s) => s.setActiveGroup)
  const setActiveItem = useStore((s) => s.setActiveItem)
  const addNote = useStore((s) => s.addNote)
  const moveNote = useStore((s) => s.moveNote)
  const togglePinNote = useStore((s) => s.togglePinNote)
  const archiveNote = useStore((s) => s.archiveNote)
  const unarchiveNote = useStore((s) => s.unarchiveNote)
  const deleteNote = useStore((s) => s.deleteNote)
  const restoreNote = useStore((s) => s.restoreNote)
  const permanentlyDeleteNote = useStore((s) => s.permanentlyDeleteNote)
  const emptyTrash = useStore((s) => s.emptyTrash)
  const activeView = useUIStore((s) => s.activeView)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const activeTagFilter = useUIStore((s) => s.activeTagFilter)
  const setActiveTagFilter = useUIStore((s) => s.setActiveTagFilter)
  const activeSection = useUIStore((s) => s.activeSection)
  const setActiveSection = useUIStore((s) => s.setActiveSection)
  const isSidebarCollapsed = useUIStore((s) => s.isSidebarCollapsed)
  const toggleSidebarCollapsed = useUIStore((s) => s.toggleSidebarCollapsed)
  const setAuthScreenOpen = useUIStore((s) => s.setAuthScreenOpen)
  const showToast = useUIStore((s) => s.showToast)

  const session = useAuthStore((s) => s.session)

  const sharedNotes = useSharedNotesStore((s) => s.notes)
  const sharedNotesLoading = useSharedNotesStore((s) => s.loading)
  const sharedNotesError = useSharedNotesStore((s) => s.error)
  const activeSharedNoteId = useSharedNotesStore((s) => s.activeNoteId)
  const activeSharedDocumentId = useSharedNotesStore((s) => s.activeDocumentId)
  const fetchSharedNotes = useSharedNotesStore((s) => s.fetchNotes)
  const sharedInvitations = useSharedNotesStore((s) => s.invitations)
  const fetchSharedInvitations = useSharedNotesStore((s) => s.fetchInvitations)
  const createSharedNote = useSharedNotesStore((s) => s.createNote)
  const createSharedDocument = useSharedNotesStore((s) => s.createDocument)
  const selectSharedNote = useSharedNotesStore((s) => s.selectNote)
  const selectSharedDocument = useSharedNotesStore((s) => s.selectDocument)
  const deleteSharedDocument = useSharedNotesStore((s) => s.deleteDocument)
  const clearSharedNotesError = useSharedNotesStore((s) => s.clearError)
  const resetSharedNotes = useSharedNotesStore((s) => s.reset)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [name, setName] = useState('')
  const [selectedIcon, setSelectedIcon] = useState<string>('folder')
  const [selectedColor, setSelectedColor] = useState<string>('default')
  const [noteToMove, setNoteToMove] = useState<Note | null>(null)
  const [noteToPermanentlyDelete, setNoteToPermanentlyDelete] = useState<Note | null>(null)
  const [emptyTrashConfirmOpen, setEmptyTrashConfirmOpen] = useState(false)
  const [sharedSettingsNoteId, setSharedSettingsNoteId] = useState<string | null>(null)
  const [sharedInvitationsOpen, setSharedInvitationsOpen] = useState(false)
  const [groupToDelete, setGroupToDelete] = useState<{ id: string; name: string } | null>(
    null,
  )
  const [sharedDocumentToDelete, setSharedDocumentToDelete] = useState<{
    folderId: string
    documentId: string
    title: string
  } | null>(null)
  const [expandedGroupIds, setExpandedGroupIds] = useState<Set<string>>(new Set())
  const [expandedSharedFolderIds, setExpandedSharedFolderIds] = useState<Set<string>>(
    new Set(),
  )
  const [sharedExpanded, setSharedExpanded] = useState(false)
  const [archiveExpanded, setArchiveExpanded] = useState(false)
  const [trashExpanded, setTrashExpanded] = useState(false)
  const collapsed = mobile ? false : isSidebarCollapsed

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  )

  useEffect(() => {
    if (session) {
      void fetchSharedNotes()
      void fetchSharedInvitations()
    } else {
      resetSharedNotes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch only when the signed-in user changes
  }, [session?.user.id])

  const sortNotes = (list: Note[]) =>
    [...list].sort((a, b) => {
      const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned))
      if (pinDiff !== 0) return pinDiff
      return b.updatedAt - a.updatedAt
    })

  const activeNotes = notes.filter((n) => !n.archivedAt && !n.deletedAt)
  const quickNotes = sortNotes(activeNotes.filter((n) => n.groupId === null))
  const archivedNotes = [...notes.filter((n) => Boolean(n.archivedAt) && !n.deletedAt)].sort(
    (a, b) => (b.archivedAt ?? b.updatedAt) - (a.archivedAt ?? a.updatedAt),
  )
  const trashedNotes = [...notes.filter((n) => Boolean(n.deletedAt))].sort(
    (a, b) => (b.deletedAt ?? b.updatedAt) - (a.deletedAt ?? a.updatedAt),
  )

  const sortedGroups = [
    ...groups.filter((g) => g.isPinned),
    ...groups.filter((g) => !g.isPinned),
  ]

  const allTags = Array.from(
    new Set([
      ...activeNotes.flatMap((note) => note.tags ?? []),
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
    selectSharedNote(null)
    setActiveSection('groups')
    setActiveGroup(groupId)
    setActiveView('notes')
    setActiveTagFilter(null)
    expandGroup(groupId)
    onNavigate?.()
  }

  const handleSelectNote = (groupId: string | null, noteId: string) => {
    selectSharedNote(null)
    setActiveSection('groups')
    if (activeGroupId !== groupId) {
      setActiveGroup(groupId)
    }
    setActiveItem(noteId)
    setActiveView('notes')
    setActiveTagFilter(null)
    if (groupId) expandGroup(groupId)
    onNavigate?.()
  }

  const handleAddQuickNote = () => {
    const id = addNote(null, t('sidebar.newNoteTitle'))
    handleSelectNote(null, id)
  }

  const handleAddNote = (groupId: string, e?: MouseEvent) => {
    e?.stopPropagation()
    const id = addNote(groupId, t('sidebar.newNoteTitle'))
    handleSelectNote(groupId, id)
  }

  const handleArchiveNote = (note: Note) => {
    archiveNote(note.id)
    showToast({
      message: t('sidebar.noteArchivedToast'),
      actionLabel: t('common.undo'),
      onAction: () => unarchiveNote(note.id),
    })
  }

  const handleTrashNote = (note: Note) => {
    deleteNote(note.id)
    showToast({
      message: t('sidebar.noteTrashedToast'),
      actionLabel: t('common.undo'),
      onAction: () => restoreNote(note.id),
    })
  }

  const handleFolderDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = sortedGroups.findIndex((g) => g.id === active.id)
    const newIndex = sortedGroups.findIndex((g) => g.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const reordered = arrayMove(sortedGroups, oldIndex, newIndex)
    reorderGroups(reordered.map((g) => g.id))
  }

  const handleMoveGroup = (groupId: string, direction: 'up' | 'down') => {
    const index = sortedGroups.findIndex((g) => g.id === groupId)
    if (index === -1) return
    const target = direction === 'up' ? index - 1 : index + 1
    if (target < 0 || target >= sortedGroups.length) return
    const reordered = arrayMove(sortedGroups, index, target)
    reorderGroups(reordered.map((g) => g.id))
  }

  const openCreateGroupDialog = () => {
    setEditingGroup(null)
    setName('')
    setSelectedIcon('folder')
    setSelectedColor('default')
    setDialogOpen(true)
  }

  const openEditGroupDialog = (group: Group) => {
    setEditingGroup(group)
    setName(group.name)
    setSelectedIcon(group.icon ?? 'folder')
    setSelectedColor(group.color ?? 'default')
    setDialogOpen(true)
  }

  const handleSelectSharedSection = () => {
    setActiveItem(null)
    setActiveTagFilter(null)
    setActiveSection('shared-notes')
    setSharedExpanded(true)
    onNavigate?.()
  }

  const handleSelectSharedFolder = (id: string) => {
    setActiveItem(null)
    setActiveTagFilter(null)
    setActiveSection('shared-notes')
    selectSharedNote(id)
    setSharedExpanded(true)
    setExpandedSharedFolderIds((previous) => new Set(previous).add(id))
  }

  const handleSelectSharedDocument = (folderId: string, documentId: string) => {
    setActiveItem(null)
    setActiveTagFilter(null)
    setActiveSection('shared-notes')
    selectSharedDocument(folderId, documentId)
    setSharedExpanded(true)
    setExpandedSharedFolderIds((previous) => new Set(previous).add(folderId))
    onNavigate?.()
  }

  const handleAddSharedFolder = (e: MouseEvent) => {
    e.stopPropagation()
    clearSharedNotesError()
    if (!session) {
      setAuthScreenOpen(true)
      return
    }
    setActiveSection('shared-notes')
    setActiveItem(null)
    setActiveTagFilter(null)
    setSharedExpanded(true)
    void createSharedNote(session.user.id, t('sidebar.untitledSharedNote')).then((folderId) => {
      if (folderId) {
        setExpandedSharedFolderIds((previous) => new Set(previous).add(folderId))
      }
    })
  }

  const handleToggleSharedFolder = (folderId: string, e: MouseEvent) => {
    e.stopPropagation()
    setExpandedSharedFolderIds((previous) => {
      const next = new Set(previous)
      if (next.has(folderId)) next.delete(folderId)
      else next.add(folderId)
      return next
    })
  }

  const handleAddSharedDocument = (folderId: string, e: MouseEvent) => {
    e.stopPropagation()
    clearSharedNotesError()
    setActiveSection('shared-notes')
    setActiveItem(null)
    setActiveTagFilter(null)
    setSharedExpanded(true)
    setExpandedSharedFolderIds((previous) => new Set(previous).add(folderId))
    void createSharedDocument(folderId, t('sidebar.newNoteTitle')).then((documentId) => {
      if (documentId) onNavigate?.()
    })
  }

  const handleToggleFilter = (tag: string) => {
    setActiveTagFilter(activeTagFilter === tag ? null : tag)
    onNavigate?.()
  }

  const handleSaveGroup = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const iconValue = selectedIcon === 'folder' ? undefined : selectedIcon
    const colorValue = selectedColor === 'default' ? undefined : selectedColor
    if (editingGroup) {
      renameGroup(editingGroup.id, trimmed)
      updateGroupAppearance(editingGroup.id, {
        icon: iconValue ?? null,
        color: colorValue ?? null,
      })
    } else {
      addGroup(trimmed, iconValue, colorValue)
    }
    setName('')
    setEditingGroup(null)
    setDialogOpen(false)
  }

  return (
    <div
      className={cn(
        'flex shrink-0 flex-col border-r border-border bg-muted/20 transition-[width] duration-200 ease-in-out',
        mobile ? 'h-full w-full border-r-0' : collapsed ? 'w-16' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex items-center py-3',
          mobile ? 'min-h-14 justify-between px-4 pr-14' : collapsed ? 'justify-between px-1.5' : 'justify-between px-4',
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <img src="/notistan-logo.png" alt="" className="size-6 shrink-0 object-contain" />
          {!collapsed && <h2 className="truncate text-sm font-semibold">Notistan</h2>}
        </div>
        {!mobile && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            title={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            onClick={toggleSidebarCollapsed}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        )}
      </div>
      <Separator />
      <div className="flex flex-col gap-1 p-2">
        <NoteSearchDialog iconOnly={collapsed} onNavigate={onNavigate} />
        <Button
          variant="secondary"
          size="sm"
          className={cn(
            'w-full',
            collapsed ? 'justify-center px-0' : 'justify-start',
            mobile && 'min-h-11',
          )}
          aria-label={t('sidebar.quickNote')}
          title={t('sidebar.quickNote')}
          onClick={handleAddQuickNote}
        >
          <SquarePen data-icon={collapsed ? undefined : 'inline-start'} />
          {!collapsed && t('sidebar.quickNote')}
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
            if (e.target !== e.currentTarget) return
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleSelectSharedSection()
            }
          }}
          className={cn(
            'group flex cursor-pointer items-center rounded-lg py-2 text-sm transition-colors hover:bg-muted',
            collapsed ? 'justify-center px-2' : 'min-h-11 gap-1 px-1.5 md:min-h-0',
            activeSection === 'shared-notes' && !activeSharedNoteId && 'bg-muted font-medium',
          )}
        >
          {!collapsed && (
            <button
              type="button"
              aria-label={
                sharedExpanded ? t('sidebar.collapseSharedNotes') : t('sidebar.expandSharedNotes')
              }
              onClick={(e) => {
                e.stopPropagation()
                setSharedExpanded((v) => !v)
              }}
              className={cn(
                'shrink-0 rounded-md text-muted-foreground hover:bg-muted',
                mobile ? 'flex size-11 items-center justify-center' : 'p-0.5',
              )}
            >
              <ChevronRight
                className={cn('size-3.5 transition-transform', sharedExpanded && 'rotate-90')}
              />
            </button>
          )}
          <Users2 className="size-4 shrink-0 text-muted-foreground" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">{t('sidebar.sharedNotes')}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                className="relative shrink-0"
                aria-label={t('sidebar.invitations', {
                  count: sharedInvitations.length,
                })}
                title={t('sidebar.invitations', {
                  count: sharedInvitations.length,
                })}
                onClick={(event) => {
                  event.stopPropagation()
                  clearSharedNotesError()
                  void fetchSharedInvitations()
                  setSharedInvitationsOpen(true)
                }}
              >
                <Mail />
                {sharedInvitations.length > 0 && (
                  <Badge className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full p-0 text-[10px]">
                    {sharedInvitations.length}
                  </Badge>
                )}
              </Button>
              <button
                type="button"
                aria-label={t('sidebar.addSharedNote')}
                onClick={handleAddSharedFolder}
                className={cn(
                  'shrink-0 rounded-md transition-opacity hover:bg-muted',
                  mobile
                    ? 'flex size-11 items-center justify-center'
                    : 'p-1 opacity-0 group-hover:opacity-100',
                )}
              >
                <Plus className="size-3.5" />
              </button>
            </>
          )}
        </div>

        {!collapsed && sharedExpanded && (
          <div className="flex max-h-[38svh] flex-col gap-0.5 overflow-y-auto overscroll-contain py-0.5 pl-6 animate-in fade-in slide-in-from-top-1 duration-150">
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
            {sharedNotesError && (
              <p role="alert" className="px-2.5 py-1.5 text-xs text-destructive">
                {sharedNotesError}
              </p>
            )}
            {sharedNotes.map((folder) => {
              const isExpanded = expandedSharedFolderIds.has(folder.id)
              const currentEmail = session?.user.email?.toLowerCase() ?? ''
              const canManage =
                folder.ownerId === session?.user.id ||
                folder.memberRoles[currentEmail] === 'manager'

              return (
                <div key={folder.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    title={folder.title || t('sidebar.untitledSharedNote')}
                    onClick={() => handleSelectSharedFolder(folder.id)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleSelectSharedFolder(folder.id)
                      }
                    }}
                    className={cn(
                      'group flex cursor-pointer items-center rounded-lg py-1.5 text-sm transition-colors hover:bg-muted',
                      mobile ? 'min-h-11 gap-1 px-1' : 'gap-1 px-1.5',
                      folder.id === activeSharedNoteId &&
                        !activeSharedDocumentId &&
                        activeSection === 'shared-notes' &&
                        'bg-muted font-medium',
                    )}
                  >
                    <button
                      type="button"
                      aria-label={
                        isExpanded
                          ? t('sidebar.collapseSharedFolder')
                          : t('sidebar.expandSharedFolder')
                      }
                      onClick={(e) => handleToggleSharedFolder(folder.id, e)}
                      className={cn(
                        'shrink-0 rounded-md text-muted-foreground hover:bg-muted',
                        mobile ? 'flex size-11 items-center justify-center' : 'p-0.5',
                      )}
                    >
                      <ChevronRight
                        className={cn(
                          'size-3.5 transition-transform',
                          isExpanded && 'rotate-90',
                        )}
                      />
                    </button>
                    <FolderLock className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="line-clamp-1 flex-1 text-left">
                      {folder.title || t('sidebar.untitledSharedNote')}
                    </span>
                    <button
                      type="button"
                      aria-label={t('sidebar.addNoteToSharedFolder')}
                      onClick={(event) => handleAddSharedDocument(folder.id, event)}
                      className={cn(
                        'shrink-0 rounded-md transition-opacity hover:bg-muted',
                        mobile
                          ? 'flex size-11 items-center justify-center'
                          : 'p-1 opacity-0 group-hover:opacity-100',
                      )}
                    >
                      <Plus className="size-3.5" />
                    </button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0"
                      aria-label={t('sharedSettings.open', {
                        title: folder.title || t('sidebar.untitledSharedNote'),
                      })}
                      title={t('sharedSettings.settings')}
                      onClick={(event) => {
                        event.stopPropagation()
                        setSharedSettingsNoteId(folder.id)
                      }}
                    >
                      <Settings2 />
                    </Button>
                  </div>

                  {isExpanded && (
                    <div className="flex flex-col gap-0.5 py-0.5 pl-6 animate-in fade-in slide-in-from-top-1 duration-150">
                      {folder.documents.map((document) => (
                        <div
                          key={document.id}
                          role="button"
                          tabIndex={0}
                          title={document.title || t('sidebar.untitledNote')}
                          onClick={() =>
                            handleSelectSharedDocument(folder.id, document.id)
                          }
                          onKeyDown={(event) => {
                            if (event.target !== event.currentTarget) return
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              handleSelectSharedDocument(folder.id, document.id)
                            }
                          }}
                          className={cn(
                            'group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
                            mobile && 'min-h-11',
                            folder.id === activeSharedNoteId &&
                              document.id === activeSharedDocumentId &&
                              activeSection === 'shared-notes' &&
                              'bg-muted font-medium',
                          )}
                        >
                          <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="line-clamp-1 flex-1 text-left">
                            {document.title || t('sidebar.untitledNote')}
                          </span>
                          {canManage && (
                            <button
                              type="button"
                              aria-label={t('sidebar.deleteNote')}
                              onClick={(event) => {
                                event.stopPropagation()
                                clearSharedNotesError()
                                setSharedDocumentToDelete({
                                  folderId: folder.id,
                                  documentId: document.id,
                                  title: document.title || t('sidebar.untitledNote'),
                                })
                              }}
                              className={cn(
                                'shrink-0 rounded-md transition-opacity hover:bg-destructive/10 hover:text-destructive',
                                mobile
                                  ? 'flex size-11 items-center justify-center'
                                  : 'p-1 opacity-0 group-hover:opacity-100',
                              )}
                            >
                              <Trash2 className="size-3" />
                            </button>
                          )}
                        </div>
                      ))}
                      {folder.documents.length === 0 && (
                        <button
                          type="button"
                          onClick={(event) => handleAddSharedDocument(folder.id, event)}
                          className="min-h-11 rounded-lg px-2.5 text-left text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:min-h-0 md:py-1.5"
                        >
                          {t('sidebar.noSharedFolderNotes')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
      <Separator />
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-0.5 p-2">
          {!collapsed && quickNotes.length > 0 && (
            <div className="mb-1 flex flex-col gap-0.5">
              <span className="px-2 py-1 text-[11px] font-medium text-muted-foreground">
                {t('sidebar.quickNotesSection')}
              </span>
              {quickNotes.map((note) => {
                const menuItems: ActionMenuItem[] = [
                  {
                    id: 'pin',
                    label: note.isPinned ? t('sidebar.unpinNote') : t('sidebar.pinNote'),
                    icon: note.isPinned ? (
                      <PinOff className="size-3.5" />
                    ) : (
                      <Pin className="size-3.5" />
                    ),
                    onSelect: () => togglePinNote(note.id),
                  },
                  {
                    id: 'move',
                    label: t('sidebar.moveNote'),
                    icon: <FolderInput className="size-3.5" />,
                    onSelect: () => setNoteToMove(note),
                  },
                  {
                    id: 'archive',
                    label: t('sidebar.archiveNote'),
                    icon: <Archive className="size-3.5" />,
                    onSelect: () => handleArchiveNote(note),
                  },
                  {
                    id: 'trash',
                    label: t('sidebar.moveToTrash'),
                    icon: <Trash2 className="size-3.5" />,
                    destructive: true,
                    separatorBefore: true,
                    onSelect: () => handleTrashNote(note),
                  },
                ]

                return (
                  <SidebarNoteRow
                    key={note.id}
                    note={note}
                    active={
                      activeSection === 'groups' &&
                      note.id === activeItemId &&
                      activeView === 'notes'
                    }
                    mobile={mobile}
                    menuItems={menuItems}
                    onSelect={() => handleSelectNote(null, note.id)}
                  />
                )
              })}
              {groups.length > 0 && <Separator className="my-1.5" />}
            </div>
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleFolderDragEnd}
          >
            <SortableContext
              items={sortedGroups.map((g) => g.id)}
              strategy={verticalListSortingStrategy}
            >
              {sortedGroups.map((group, index) => {
                const isExpanded = expandedGroupIds.has(group.id)
                const isActiveGroup = activeSection === 'groups' && group.id === activeGroupId
                const groupNotes = sortNotes(
                  activeNotes.filter((n) => n.groupId === group.id),
                )

                return (
                  <SidebarFolderItem
                    key={group.id}
                    group={group}
                    notes={groupNotes}
                    index={index}
                    totalGroups={sortedGroups.length}
                    collapsed={collapsed}
                    mobile={mobile}
                    isExpanded={isExpanded}
                    isActiveGroup={isActiveGroup}
                    activeSection={activeSection}
                    activeView={activeView}
                    activeItemId={activeItemId}
                    onSelectGroup={handleSelectGroup}
                    onToggleExpand={handleToggleExpand}
                    onAddNote={handleAddNote}
                    onEditGroup={openEditGroupDialog}
                    onTogglePinGroup={togglePinGroup}
                    onMoveGroup={handleMoveGroup}
                    onDeleteGroup={(g) => setGroupToDelete({ id: g.id, name: g.name })}
                    onSelectNote={handleSelectNote}
                    onTogglePinNote={togglePinNote}
                    onOpenMoveNote={setNoteToMove}
                    onArchiveNote={handleArchiveNote}
                    onTrashNote={handleTrashNote}
                  />
                )
              })}
            </SortableContext>
          </DndContext>

          {!collapsed && groups.length === 0 && quickNotes.length === 0 && (
            <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
              {t('sidebar.noGroups')}
            </p>
          )}
        </div>
        {!collapsed && allTags.length > 0 && (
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
                  className={cn('cursor-pointer gap-1', mobile && 'min-h-11 px-3')}
                >
                  <TagIcon className="size-3" />
                  {tag}
                </Badge>
              ))}
            </div>
          </>
        )}

        {!collapsed && (
          <>
            <Separator />
            <div className="flex flex-col gap-0.5 p-2">
              <button
                type="button"
                onClick={() => setArchiveExpanded((v) => !v)}
                className={cn(
                  'flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                  mobile && 'min-h-11',
                )}
              >
                <ChevronRight
                  className={cn('size-3.5 transition-transform', archiveExpanded && 'rotate-90')}
                />
                <Archive className="size-3.5 shrink-0" />
                <span className="flex-1 text-left">{t('sidebar.archiveSection')}</span>
                {archivedNotes.length > 0 && (
                  <span className="text-[11px] tabular-nums">{archivedNotes.length}</span>
                )}
              </button>
              {archiveExpanded && (
                <div className="flex flex-col gap-0.5 py-0.5 pl-4 animate-in fade-in slide-in-from-top-1 duration-150">
                  {archivedNotes.map((note) => (
                    <SidebarNoteRow
                      key={note.id}
                      note={note}
                      active={
                        activeSection === 'groups' &&
                        note.id === activeItemId &&
                        activeView === 'notes'
                      }
                      mobile={mobile}
                      icon={<Archive className="size-3.5 shrink-0 text-muted-foreground" />}
                      onSelect={() => handleSelectNote(note.groupId, note.id)}
                      menuItems={[
                        {
                          id: 'unarchive',
                          label: t('sidebar.unarchiveNote'),
                          icon: <ArchiveRestore className="size-3.5" />,
                          onSelect: () => unarchiveNote(note.id),
                        },
                        {
                          id: 'trash',
                          label: t('sidebar.moveToTrash'),
                          icon: <Trash2 className="size-3.5" />,
                          destructive: true,
                          separatorBefore: true,
                          onSelect: () => handleTrashNote(note),
                        },
                      ]}
                    />
                  ))}
                  {archivedNotes.length === 0 && (
                    <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
                      {t('sidebar.noArchivedNotes')}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTrashExpanded((v) => !v)}
                  className={cn(
                    'flex flex-1 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                    mobile && 'min-h-11',
                  )}
                >
                  <ChevronRight
                    className={cn('size-3.5 transition-transform', trashExpanded && 'rotate-90')}
                  />
                  <Trash2 className="size-3.5 shrink-0" />
                  <span className="flex-1 text-left">{t('sidebar.trashSection')}</span>
                  {trashedNotes.length > 0 && (
                    <span className="text-[11px] tabular-nums">{trashedNotes.length}</span>
                  )}
                </button>
                {trashedNotes.length > 0 && trashExpanded && (
                  <button
                    type="button"
                    onClick={() => setEmptyTrashConfirmOpen(true)}
                    className="rounded-md px-2 py-1 text-[11px] font-medium text-destructive transition-colors hover:bg-destructive/10"
                  >
                    {t('sidebar.emptyTrash')}
                  </button>
                )}
              </div>
              {trashExpanded && (
                <div className="flex flex-col gap-0.5 py-0.5 pl-4 animate-in fade-in slide-in-from-top-1 duration-150">
                  {trashedNotes.map((note) => (
                    <SidebarNoteRow
                      key={note.id}
                      note={note}
                      active={
                        activeSection === 'groups' &&
                        note.id === activeItemId &&
                        activeView === 'notes'
                      }
                      mobile={mobile}
                      icon={<Trash2 className="size-3.5 shrink-0 text-muted-foreground" />}
                      onSelect={() => handleSelectNote(note.groupId, note.id)}
                      menuItems={[
                        {
                          id: 'restore',
                          label: t('sidebar.restoreNote'),
                          icon: <RotateCcw className="size-3.5" />,
                          onSelect: () => restoreNote(note.id),
                        },
                        {
                          id: 'permanent-delete',
                          label: t('sidebar.deletePermanently'),
                          icon: <Trash2 className="size-3.5" />,
                          destructive: true,
                          separatorBefore: true,
                          onSelect: () => setNoteToPermanentlyDelete(note),
                        },
                      ]}
                    />
                  ))}
                  {trashedNotes.length === 0 && (
                    <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
                      {t('sidebar.noTrashedNotes')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </ScrollArea>
      <Separator />
      <div className="flex flex-col gap-1 p-2">
        <Button
          variant="ghost"
          className={cn('w-full', collapsed ? 'justify-center px-0' : 'justify-start')}
          aria-label={t('sidebar.addGroup')}
          title={t('sidebar.addGroup')}
          onClick={openCreateGroupDialog}
        >
          <Plus data-icon={collapsed ? undefined : 'inline-start'} />
          {!collapsed && t('sidebar.addGroup')}
        </Button>
        <Separator className="my-1" />
        <SettingsDialog iconOnly={collapsed} />
        {!collapsed && (
          <p className="px-2.5 pt-1 text-center text-xs text-muted-foreground">
            {t('sidebar.version', { version: APP_VERSION })}
          </p>
        )}
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setEditingGroup(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingGroup ? t('sidebar.editGroupTitle') : t('sidebar.newGroupTitle')}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSaveGroup()
                }
              }}
              placeholder={t('sidebar.groupNamePlaceholder')}
            />
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t('sidebar.groupIconLabel')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FOLDER_ICONS.map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedIcon(id)}
                    className={cn(
                      'flex size-9 items-center justify-center rounded-lg border transition-colors hover:bg-muted',
                      selectedIcon === id &&
                        'border-primary bg-muted text-foreground ring-1 ring-primary/30',
                    )}
                  >
                    <Icon className={cn('size-4', getFolderIconColorClass(selectedColor))} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t('sidebar.groupColorLabel')}
              </span>
              <div className="flex flex-wrap gap-2">
                {FOLDER_COLORS.map(({ id, dotClass }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedColor(id)}
                    className={cn(
                      'flex size-7 items-center justify-center rounded-full border transition-transform hover:scale-105',
                      selectedColor === id && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
                    )}
                  >
                    <span className={cn('size-4 rounded-full', dotClass)} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleSaveGroup}>
              {editingGroup ? t('common.save') : t('common.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(noteToMove)}
        onOpenChange={(open) => {
          if (!open) setNoteToMove(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('sidebar.moveNoteTitle')}</DialogTitle>
          </DialogHeader>
          <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                if (!noteToMove) return
                moveNote(noteToMove.id, null)
                setNoteToMove(null)
              }}
              className={cn(
                'flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted',
                noteToMove?.groupId === null && 'bg-muted font-medium',
              )}
            >
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate">{t('sidebar.moveNoteNoFolder')}</span>
              {noteToMove?.groupId === null && <Check className="size-4 text-primary" />}
            </button>
            {groups.map((group) => {
              const Icon = getFolderIcon(group.icon)
              const isCurrent = noteToMove?.groupId === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    if (!noteToMove) return
                    moveNote(noteToMove.id, group.id)
                    expandGroup(group.id)
                    setNoteToMove(null)
                  }}
                  className={cn(
                    'flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted',
                    isCurrent && 'bg-muted font-medium',
                  )}
                >
                  <Icon className={cn('size-4 shrink-0', getFolderIconColorClass(group.color))} />
                  <span className="flex-1 truncate">{group.name}</span>
                  {isCurrent && <Check className="size-4 text-primary" />}
                </button>
              )
            })}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={emptyTrashConfirmOpen}
        onOpenChange={setEmptyTrashConfirmOpen}
        title={t('sidebar.emptyTrashTitle')}
        description={t('sidebar.emptyTrashConfirm', { count: trashedNotes.length })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('sidebar.emptyTrash')}
        destructive
        onConfirm={() => emptyTrash()}
      />

      <ConfirmDialog
        open={Boolean(noteToPermanentlyDelete)}
        onOpenChange={(open) => {
          if (!open) setNoteToPermanentlyDelete(null)
        }}
        title={t('sidebar.permanentDeleteTitle')}
        description={t('sidebar.permanentDeleteConfirm', {
          name: noteToPermanentlyDelete?.title || t('sidebar.untitledNote'),
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('sidebar.deletePermanently')}
        destructive
        onConfirm={() => {
          if (noteToPermanentlyDelete) {
            permanentlyDeleteNote(noteToPermanentlyDelete.id)
          }
        }}
      />

      <SharedNoteSettingsDialog
        noteId={sharedSettingsNoteId}
        open={Boolean(sharedSettingsNoteId)}
        onOpenChange={(open) => {
          if (!open) setSharedSettingsNoteId(null)
        }}
      />

      <SharedInvitationsDialog
        open={sharedInvitationsOpen}
        onOpenChange={setSharedInvitationsOpen}
      />

      <ConfirmDialog
        open={Boolean(groupToDelete)}
        onOpenChange={(open) => {
          if (!open) setGroupToDelete(null)
        }}
        title={t('sidebar.deleteGroupTitle')}
        description={t('sidebar.deleteGroupConfirm', {
          name: groupToDelete?.name ?? '',
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        destructive
        onConfirm={() => {
          if (groupToDelete) deleteGroup(groupToDelete.id)
        }}
      />

      <ConfirmDialog
        open={Boolean(sharedDocumentToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setSharedDocumentToDelete(null)
            clearSharedNotesError()
          }
        }}
        title={t('sidebar.deleteSharedDocumentTitle')}
        description={t('sidebar.deleteSharedDocumentConfirm', {
          name: sharedDocumentToDelete?.title ?? '',
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        destructive
        error={sharedNotesError}
        onConfirm={async () => {
          if (sharedDocumentToDelete) {
            return deleteSharedDocument(
              sharedDocumentToDelete.folderId,
              sharedDocumentToDelete.documentId,
            )
          }
          return false
        }}
      />
    </div>
  )
}

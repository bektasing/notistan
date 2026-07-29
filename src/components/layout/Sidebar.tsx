import { useEffect, useState, type MouseEvent } from 'react'
import {
  ChevronRight,
  FileText,
  Folder,
  FolderLock,
  LoaderCircle,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings2,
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
import { ConfirmDialog } from '@/components/layout/ConfirmDialog'
import { NoteSearchDialog } from '@/components/layout/NoteSearchDialog'
import { SharedNoteSettingsDialog } from '@/components/layout/SharedNoteSettingsDialog'
import { SharedInvitationsDialog } from '@/components/layout/SharedInvitationsDialog'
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
  const [name, setName] = useState('')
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
  const collapsed = mobile ? false : isSidebarCollapsed

  useEffect(() => {
    if (session) {
      void fetchSharedNotes()
      void fetchSharedInvitations()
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
    selectSharedNote(null)
    setActiveSection('groups')
    setActiveGroup(groupId)
    setActiveView('notes')
    setActiveTagFilter(null)
    expandGroup(groupId)
    onNavigate?.()
  }

  const handleSelectNote = (groupId: string, noteId: string) => {
    selectSharedNote(null)
    setActiveSection('groups')
    if (activeGroupId !== groupId) {
      setActiveGroup(groupId)
    }
    setActiveItem(noteId)
    setActiveView('notes')
    setActiveTagFilter(null)
    expandGroup(groupId)
    onNavigate?.()
  }

  const handleAddNote = (groupId: string, e: MouseEvent) => {
    e.stopPropagation()
    addNote(groupId, t('sidebar.newNoteTitle'))
    const created = useStore.getState().notes.filter((n) => n.groupId === groupId).at(-1)
    if (created) handleSelectNote(groupId, created.id)
    else expandGroup(groupId)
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
      <div className="p-2">
        <NoteSearchDialog iconOnly={collapsed} onNavigate={onNavigate} />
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
                    if (e.target !== e.currentTarget) return
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleSelectGroup(group.id)
                    }
                  }}
                  className={cn(
                    'group flex cursor-pointer items-center rounded-lg py-2 text-sm transition-colors hover:bg-muted',
                    collapsed ? 'justify-center px-2' : 'min-h-11 gap-1 px-1.5 md:min-h-0',
                    isActiveGroup && (activeView === 'todos' || !activeItemId) && 'bg-muted font-medium',
                  )}
                >
                  {!collapsed && (
                    <button
                      type="button"
                      aria-label={isExpanded ? t('sidebar.collapseGroup') : t('sidebar.expandGroup')}
                      onClick={(e) => handleToggleExpand(group.id, e)}
                      className={cn(
                        'shrink-0 rounded-md text-muted-foreground hover:bg-muted',
                        mobile ? 'flex size-11 items-center justify-center' : 'p-0.5',
                      )}
                    >
                      <ChevronRight
                        className={cn('size-3.5 transition-transform', isExpanded && 'rotate-90')}
                      />
                    </button>
                  )}
                  <Folder className="size-4 shrink-0 text-muted-foreground" />
                  {!collapsed && (
                    <>
                      <span className="line-clamp-1 flex-1 text-left">{group.name}</span>
                      <button
                        type="button"
                        aria-label={t('sidebar.addNoteToGroup')}
                        onClick={(e) => handleAddNote(group.id, e)}
                        className={cn(
                          'shrink-0 rounded-md transition-opacity hover:bg-muted',
                          mobile
                            ? 'flex size-11 items-center justify-center'
                            : 'p-1 opacity-0 group-hover:opacity-100',
                        )}
                      >
                        <Plus className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('sidebar.deleteGroup')}
                        onClick={(e) => {
                          e.stopPropagation()
                          setGroupToDelete({ id: group.id, name: group.name })
                        }}
                        className={cn(
                          'shrink-0 rounded-md transition-opacity hover:bg-destructive/10 hover:text-destructive',
                          mobile
                            ? 'flex size-11 items-center justify-center'
                            : 'p-1 opacity-0 group-hover:opacity-100',
                        )}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </>
                  )}
                </div>

                {!collapsed && isExpanded && (
                  <div className="flex flex-col gap-0.5 py-0.5 pl-6 animate-in fade-in slide-in-from-top-1 duration-150">
                    {groupNotes.map((note) => (
                      <div
                        key={note.id}
                        role="button"
                        tabIndex={0}
                        title={note.title || t('sidebar.untitledNote')}
                        onClick={() => handleSelectNote(group.id, note.id)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            handleSelectNote(group.id, note.id)
                          }
                        }}
                        className={cn(
                          'group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
                          mobile && 'min-h-11',
                          activeSection === 'groups' &&
                            note.id === activeItemId &&
                            activeView === 'notes' &&
                            'bg-muted font-medium',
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
                          className={cn(
                            'shrink-0 rounded-md transition-opacity hover:bg-destructive/10 hover:text-destructive',
                            mobile
                              ? 'flex size-11 items-center justify-center'
                              : 'p-1 opacity-0 group-hover:opacity-100',
                          )}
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
          {!collapsed && groups.length === 0 && (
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
      </ScrollArea>
      <Separator />
      <div className="flex flex-col gap-1 p-2">
        <Button
          variant="ghost"
          className={cn('w-full', collapsed ? 'justify-center px-0' : 'justify-start')}
          aria-label={t('sidebar.addGroup')}
          title={t('sidebar.addGroup')}
          onClick={() => setDialogOpen(true)}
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

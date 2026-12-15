import { useState, type MouseEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  FolderInput,
  GripVertical,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Trash2,
} from 'lucide-react'

import type { Group, Note } from '@/types'
import { ActionMenu, type ActionMenuItem } from '@/components/layout/ActionMenu'
import { SidebarNoteRow } from '@/components/layout/SidebarNoteRow'
import { getFolderIcon, getFolderIconColorClass } from '@/lib/folder-appearance'
import { useTranslation } from '@/hooks/use-translation'
import { cn } from '@/lib/utils'

interface SidebarFolderItemProps {
  group: Group
  notes: Note[]
  index: number
  totalGroups: number
  collapsed: boolean
  mobile: boolean
  isExpanded: boolean
  isActiveGroup: boolean
  activeSection: 'groups' | 'shared-notes'
  activeView: 'notes' | 'todos'
  activeItemId: string | null
  onSelectGroup: (groupId: string) => void
  onToggleExpand: (groupId: string, e: MouseEvent) => void
  onAddNote: (groupId: string, e?: MouseEvent) => void
  onEditGroup: (group: Group) => void
  onTogglePinGroup: (groupId: string) => void
  onMoveGroup: (groupId: string, direction: 'up' | 'down') => void
  onDeleteGroup: (group: Group) => void
  onSelectNote: (groupId: string, noteId: string) => void
  onTogglePinNote: (noteId: string) => void
  onOpenMoveNote: (note: Note) => void
  onArchiveNote: (note: Note) => void
  onTrashNote: (note: Note) => void
}

export function SidebarFolderItem({
  group,
  notes,
  index,
  totalGroups,
  collapsed,
  mobile,
  isExpanded,
  isActiveGroup,
  activeSection,
  activeView,
  activeItemId,
  onSelectGroup,
  onToggleExpand,
  onAddNote,
  onEditGroup,
  onTogglePinGroup,
  onMoveGroup,
  onDeleteGroup,
  onSelectNote,
  onTogglePinNote,
  onOpenMoveNote,
  onArchiveNote,
  onTrashNote,
}: SidebarFolderItemProps) {
  const { t } = useTranslation()
  const [contextPos, setContextPos] = useState<{ x: number; y: number } | null>(null)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: group.id,
    disabled: collapsed || mobile,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const FolderIcon = getFolderIcon(group.icon)
  const iconColorClass = getFolderIconColorClass(group.color)

  const folderMenuItems: ActionMenuItem[] = [
    {
      id: 'add-note',
      label: t('sidebar.addNoteToGroup'),
      icon: <Plus className="size-3.5" />,
      onSelect: () => onAddNote(group.id),
    },
    {
      id: 'rename',
      label: t('sidebar.renameGroup'),
      icon: <Pencil className="size-3.5" />,
      onSelect: () => onEditGroup(group),
    },
    {
      id: 'pin-group',
      label: group.isPinned ? t('sidebar.unpinGroup') : t('sidebar.pinGroup'),
      icon: group.isPinned ? (
        <PinOff className="size-3.5" />
      ) : (
        <Pin className="size-3.5" />
      ),
      onSelect: () => onTogglePinGroup(group.id),
    },
    {
      id: 'move-up',
      label: t('sidebar.moveUp'),
      icon: <ArrowUp className="size-3.5" />,
      disabled: index === 0,
      separatorBefore: true,
      onSelect: () => onMoveGroup(group.id, 'up'),
    },
    {
      id: 'move-down',
      label: t('sidebar.moveDown'),
      icon: <ArrowDown className="size-3.5" />,
      disabled: index >= totalGroups - 1,
      onSelect: () => onMoveGroup(group.id, 'down'),
    },
    {
      id: 'delete',
      label: t('sidebar.deleteGroup'),
      icon: <Trash2 className="size-3.5" />,
      destructive: true,
      separatorBefore: true,
      onSelect: () => onDeleteGroup(group),
    },
  ]

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(isDragging && 'relative z-20 opacity-60')}
    >
      <div
        role="button"
        tabIndex={0}
        title={group.name}
        onClick={() => onSelectGroup(group.id)}
        onDoubleClick={(e) => {
          if (collapsed) return
          e.stopPropagation()
          onEditGroup(group)
        }}
        onContextMenu={(e) => {
          if (collapsed || mobile) return
          e.preventDefault()
          setContextPos({ x: e.clientX, y: e.clientY })
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelectGroup(group.id)
          }
        }}
        className={cn(
          'group flex cursor-pointer items-center rounded-lg py-1.5 text-sm transition-colors hover:bg-muted',
          collapsed ? 'justify-center px-2 py-2' : 'min-h-11 gap-1 px-1.5 md:min-h-0',
          isActiveGroup && (activeView === 'todos' || !activeItemId) && 'bg-muted font-medium',
        )}
      >
        {!collapsed && !mobile && (
          <span
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            className="flex shrink-0 cursor-grab items-center text-muted-foreground/40 opacity-0 transition-opacity hover:text-muted-foreground group-hover:opacity-100 active:cursor-grabbing"
          >
            <GripVertical className="size-3" />
          </span>
        )}
        {!collapsed && (
          <button
            type="button"
            aria-label={isExpanded ? t('sidebar.collapseGroup') : t('sidebar.expandGroup')}
            onClick={(e) => onToggleExpand(group.id, e)}
            className={cn(
              'shrink-0 rounded-md text-muted-foreground hover:bg-muted-foreground/15',
              mobile ? 'flex size-10 items-center justify-center' : 'p-0.5',
            )}
          >
            <ChevronRight
              className={cn('size-3.5 transition-transform', isExpanded && 'rotate-90')}
            />
          </button>
        )}
        <FolderIcon className={cn('size-4 shrink-0', iconColorClass)} />
        {!collapsed && (
          <>
            <span className="line-clamp-1 flex-1 text-left">{group.name}</span>
            {group.isPinned && (
              <Pin className="size-3 shrink-0 text-amber-500" />
            )}
            <button
              type="button"
              aria-label={t('sidebar.addNoteToGroup')}
              onClick={(e) => onAddNote(group.id, e)}
              className={cn(
                'shrink-0 rounded-md text-muted-foreground transition-opacity hover:bg-muted-foreground/15 hover:text-foreground',
                mobile
                  ? 'flex size-10 items-center justify-center'
                  : 'p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
              )}
            >
              <Plus className="size-3.5" />
            </button>
            <ActionMenu
              items={folderMenuItems}
              ariaLabel={t('sidebar.groupActions')}
              mobile={mobile}
              openExternalPosition={contextPos}
              onCloseExternal={() => setContextPos(null)}
            />
          </>
        )}
      </div>

      {!collapsed && isExpanded && (
        <div className="flex flex-col gap-0.5 py-0.5 pl-6 animate-in fade-in slide-in-from-top-1 duration-150">
          {notes.map((note) => {
            const noteMenuItems: ActionMenuItem[] = [
              {
                id: 'pin',
                label: note.isPinned ? t('sidebar.unpinNote') : t('sidebar.pinNote'),
                icon: note.isPinned ? (
                  <PinOff className="size-3.5" />
                ) : (
                  <Pin className="size-3.5" />
                ),
                onSelect: () => onTogglePinNote(note.id),
              },
              {
                id: 'move',
                label: t('sidebar.moveNote'),
                icon: <FolderInput className="size-3.5" />,
                onSelect: () => onOpenMoveNote(note),
              },
              {
                id: 'archive',
                label: t('sidebar.archiveNote'),
                icon: <Archive className="size-3.5" />,
                onSelect: () => onArchiveNote(note),
              },
              {
                id: 'trash',
                label: t('sidebar.moveToTrash'),
                icon: <Trash2 className="size-3.5" />,
                destructive: true,
                separatorBefore: true,
                onSelect: () => onTrashNote(note),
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
                menuItems={noteMenuItems}
                onSelect={() => onSelectNote(group.id, note.id)}
              />
            )
          })}
          {notes.length === 0 && (
            <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
              {t('sidebar.noNotes')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

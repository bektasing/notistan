import { useState, type ReactNode } from 'react'
import { FileText, Pin } from 'lucide-react'

import type { Note } from '@/types'
import { ActionMenu, type ActionMenuItem } from '@/components/layout/ActionMenu'
import { useTranslation } from '@/hooks/use-translation'
import { cn } from '@/lib/utils'

interface SidebarNoteRowProps {
  note: Note
  active: boolean
  mobile: boolean
  icon?: ReactNode
  menuItems: ActionMenuItem[]
  onSelect: () => void
}

export function SidebarNoteRow({
  note,
  active,
  mobile,
  icon,
  menuItems,
  onSelect,
}: SidebarNoteRowProps) {
  const { t } = useTranslation()
  const [contextPos, setContextPos] = useState<{ x: number; y: number } | null>(null)
  const displayTitle = note.title || t('sidebar.untitledNote')

  return (
    <div
      role="button"
      tabIndex={0}
      title={displayTitle}
      onClick={onSelect}
      onContextMenu={(e) => {
        if (mobile) return
        e.preventDefault()
        setContextPos({ x: e.clientX, y: e.clientY })
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
      className={cn(
        'group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-muted',
        mobile && 'min-h-11',
        active && 'bg-muted font-medium',
      )}
    >
      {icon ??
        (note.isPinned ? (
          <Pin className="size-3.5 shrink-0 text-amber-500" />
        ) : (
          <FileText className="size-3.5 shrink-0 text-muted-foreground" />
        ))}
      <span className="line-clamp-1 flex-1 text-left">{displayTitle}</span>
      <ActionMenu
        items={menuItems}
        ariaLabel={t('sidebar.noteActions')}
        mobile={mobile}
        openExternalPosition={contextPos}
        onCloseExternal={() => setContextPos(null)}
      />
    </div>
  )
}

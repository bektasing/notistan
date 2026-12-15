import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { MoreHorizontal } from 'lucide-react'

import { cn } from '@/lib/utils'

export interface ActionMenuItem {
  id: string
  label: string
  icon?: ReactNode
  destructive?: boolean
  disabled?: boolean
  separatorBefore?: boolean
  onSelect: () => void
}

interface ActionMenuProps {
  items: ActionMenuItem[]
  ariaLabel: string
  mobile?: boolean
  triggerClassName?: string
  openExternalPosition?: { x: number; y: number } | null
  onCloseExternal?: () => void
}

export function ActionMenu({
  items,
  ariaLabel,
  mobile = false,
  triggerClassName,
  openExternalPosition = null,
  onCloseExternal,
}: ActionMenuProps) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const isOpen = open || Boolean(openExternalPosition)

  const close = () => {
    setOpen(false)
    onCloseExternal?.()
  }

  useLayoutEffect(() => {
    if (!isOpen) return

    const menuWidth = 200
    const estimatedHeight = Math.min(items.length * 38 + 16, 320)
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight

    let left: number
    let top: number

    if (openExternalPosition) {
      left = openExternalPosition.x
      top = openExternalPosition.y
    } else if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      left = rect.right - menuWidth
      top = rect.bottom + 4
    } else {
      return
    }

    if (left + menuWidth > viewportW - 8) left = viewportW - menuWidth - 8
    if (left < 8) left = 8
    if (top + estimatedHeight > viewportH - 8) {
      top = Math.max(8, top - estimatedHeight - (openExternalPosition ? 0 : 32))
    }

    setCoords({ top, left })
  }, [isOpen, openExternalPosition, items.length])

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return
      }
      close()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', close)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', close)
    }
  })

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation()
          if (openExternalPosition) {
            onCloseExternal?.()
            return
          }
          setOpen((prev) => !prev)
        }}
        className={cn(
          'shrink-0 rounded-md text-muted-foreground transition-opacity hover:bg-muted-foreground/15 hover:text-foreground',
          mobile
            ? 'flex size-10 items-center justify-center'
            : 'p-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
          isOpen && 'opacity-100 bg-muted-foreground/15 text-foreground',
          triggerClassName,
        )}
      >
        <MoreHorizontal className="size-3.5" />
      </button>

      {isOpen &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: coords.top, left: coords.left }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 w-48 rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/5 animate-in fade-in zoom-in-95 duration-100"
          >
            {items.map((item) => (
              <div key={item.id}>
                {item.separatorBefore && (
                  <div className="my-1 h-px bg-border" role="separator" />
                )}
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    close()
                    item.onSelect()
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors outline-none',
                    'hover:bg-muted focus-visible:bg-muted disabled:pointer-events-none disabled:opacity-40',
                    item.destructive &&
                      'text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10',
                  )}
                >
                  {item.icon && (
                    <span className="flex size-3.5 shrink-0 items-center justify-center">
                      {item.icon}
                    </span>
                  )}
                  <span className="truncate">{item.label}</span>
                </button>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}

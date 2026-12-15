import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Bold, Code, Italic, Link2, Strikethrough } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'

interface FloatingFormatBarProps {
  containerRef: RefObject<HTMLDivElement | null>
  onContentMutated: () => void
}

export function FloatingFormatBar({
  containerRef,
  onContentMutated,
}: FloatingFormatBarProps) {
  const { t } = useTranslation()
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null)

  useEffect(() => {
    const updatePosition = () => {
      const root = containerRef.current
      const selection = window.getSelection()
      if (!root || !selection || selection.isCollapsed || selection.rangeCount === 0) {
        setCoords(null)
        return
      }

      const range = selection.getRangeAt(0)
      const anchor = range.commonAncestorContainer
      if (!root.contains(anchor) || !selection.toString().trim()) {
        setCoords(null)
        return
      }

      const rect = range.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) {
        setCoords(null)
        return
      }

      const barWidth = 196
      const barHeight = 36
      let left = rect.left + rect.width / 2 - barWidth / 2
      let top = rect.top - barHeight - 8

      left = Math.max(8, Math.min(left, window.innerWidth - barWidth - 8))
      if (top < 8) {
        top = Math.min(window.innerHeight - barHeight - 8, rect.bottom + 8)
      }

      setCoords({ top, left })
    }

    document.addEventListener('selectionchange', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)

    return () => {
      document.removeEventListener('selectionchange', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [containerRef])

  const applyCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value)
    onContentMutated()
  }

  const applyInlineCode = () => {
    const selection = window.getSelection()
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return
    const range = selection.getRangeAt(0)
    const selectedText = selection.toString()
    if (!selectedText) return

    const parentCode =
      range.commonAncestorContainer instanceof HTMLElement
        ? range.commonAncestorContainer.closest('code')
        : range.commonAncestorContainer.parentElement?.closest('code')

    if (parentCode && containerRef.current?.contains(parentCode)) {
      const textNode = document.createTextNode(parentCode.textContent ?? '')
      parentCode.replaceWith(textNode)
      onContentMutated()
      return
    }

    const codeEl = document.createElement('code')
    codeEl.className = 'rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]'
    codeEl.textContent = selectedText
    range.deleteContents()
    range.insertNode(codeEl)
    range.setStartAfter(codeEl)
    range.collapse(true)
    selection.removeAllRanges()
    selection.addRange(range)
    onContentMutated()
  }

  const applyLink = () => {
    const url = window.prompt(t('editor.linkPrompt'), 'https://')
    if (!url || !url.trim()) return
    const normalized = /^https?:\/\//i.test(url.trim())
      ? url.trim()
      : `https://${url.trim()}`
    applyCommand('createLink', normalized)
  }

  if (!coords) return null

  return createPortal(
    <div
      role="toolbar"
      aria-label={t('editor.formatToolbar')}
      style={{ top: coords.top, left: coords.left }}
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-50 flex items-center gap-0.5 rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 animate-in fade-in zoom-in-95 duration-100"
    >
      <button
        type="button"
        title={t('editor.bold')}
        aria-label={t('editor.bold')}
        onClick={() => applyCommand('bold')}
        className="flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-muted"
      >
        <Bold className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('editor.italic')}
        aria-label={t('editor.italic')}
        onClick={() => applyCommand('italic')}
        className="flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-muted"
      >
        <Italic className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('editor.strikethrough')}
        aria-label={t('editor.strikethrough')}
        onClick={() => applyCommand('strikeThrough')}
        className="flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-muted"
      >
        <Strikethrough className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('editor.inlineCode')}
        aria-label={t('editor.inlineCode')}
        onClick={applyInlineCode}
        className="flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-muted"
      >
        <Code className="size-3.5" />
      </button>
      <button
        type="button"
        title={t('editor.link')}
        aria-label={t('editor.link')}
        onClick={applyLink}
        className="flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-muted"
      >
        <Link2 className="size-3.5" />
      </button>
    </div>,
    document.body,
  )
}

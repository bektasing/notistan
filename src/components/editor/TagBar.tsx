import { useEffect, useRef, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface TagBarProps {
  tags: string[]
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
}

export function TagBar({ tags, onAddTag, onRemoveTag }: TagBarProps) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [adding, setAdding] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (adding) inputRef.current?.focus()
  }, [adding])

  const handleAdd = () => {
    const trimmed = value.trim()
    if (!trimmed) return
    onAddTag(trimmed)
    setValue('')
    setAdding(false)
  }

  return (
    <div data-note-tags className="mb-4 flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary" className="gap-1 pr-1">
          {tag}
          <button
            type="button"
            aria-label={t('tagBar.removeTagAria', { tag })}
            onClick={() => onRemoveTag(tag)}
            className="flex size-11 items-center justify-center rounded-full hover:bg-foreground/10 sm:size-auto sm:p-0.5"
          >
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      {adding ? (
        <div className="flex min-w-0 items-center gap-1">
          <Input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAdd()
              }
              if (e.key === 'Escape') {
                setValue('')
                setAdding(false)
              }
            }}
            placeholder={t('tagBar.addTagPlaceholder')}
            className="h-9 min-h-9 w-32 text-xs sm:h-7 sm:min-h-0"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!value.trim()}
            aria-label={t('tagBar.confirmAddTag')}
            onClick={handleAdd}
          >
            <Check />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('common.cancel')}
            onClick={() => {
              setValue('')
              setAdding(false)
            }}
          >
            <X />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => setAdding(true)}
        >
          <Plus data-icon="inline-start" />
          {t('tagBar.addTagButton')}
        </Button>
      )}
    </div>
  )
}

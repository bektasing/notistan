import { useState } from 'react'
import { X } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

interface TagBarProps {
  tags: string[]
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
}

export function TagBar({ tags, onAddTag, onRemoveTag }: TagBarProps) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')

  const handleAdd = () => {
    const trimmed = value.trim()
    if (!trimmed) return
    onAddTag(trimmed)
    setValue('')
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
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            handleAdd()
          }
        }}
        placeholder={t('tagBar.addTagPlaceholder')}
        className="min-h-11 w-full flex-1 text-xs sm:h-6 sm:min-h-0 sm:w-28 sm:flex-none"
      />
    </div>
  )
}

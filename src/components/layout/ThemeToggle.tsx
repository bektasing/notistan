import { Moon, NotebookText, Sun, Trees, Waves } from 'lucide-react'
import { useTheme } from 'next-themes'

import { useTranslation } from '@/hooks/use-translation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const THEME_OPTIONS = [
  { value: 'light', labelKey: 'theme.light', icon: Sun },
  { value: 'dark', labelKey: 'theme.dark', icon: Moon },
  { value: 'ocean', labelKey: 'theme.ocean', icon: Waves },
  { value: 'forest', labelKey: 'theme.forest', icon: Trees },
  { value: 'notepad', labelKey: 'theme.notepad', icon: NotebookText },
] as const

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const { t } = useTranslation()

  return (
    <Select
      value={theme ?? 'system'}
      onValueChange={(value) => {
        if (value) setTheme(value)
      }}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={t('theme.placeholder')} />
      </SelectTrigger>
      <SelectContent>
        {THEME_OPTIONS.map(({ value, labelKey, icon: Icon }) => (
          <SelectItem key={value} value={value}>
            <Icon className="size-4 text-muted-foreground" />
            {t(labelKey)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

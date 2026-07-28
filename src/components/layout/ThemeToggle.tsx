import { Moon, NotebookText, Sun, Trees, Waves } from 'lucide-react'
import { useTheme } from 'next-themes'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const THEME_OPTIONS = [
  { value: 'light', label: 'Aydınlık', icon: Sun },
  { value: 'dark', label: 'Karanlık', icon: Moon },
  { value: 'ocean', label: 'Ocean', icon: Waves },
  { value: 'forest', label: 'Forest', icon: Trees },
  { value: 'notepad', label: 'Klasik Not Defteri', icon: NotebookText },
] as const

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <Select
      value={theme ?? 'system'}
      onValueChange={(value) => {
        if (value) setTheme(value)
      }}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Tema seçin" />
      </SelectTrigger>
      <SelectContent>
        {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
          <SelectItem key={value} value={value}>
            <Icon className="size-4 text-muted-foreground" />
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

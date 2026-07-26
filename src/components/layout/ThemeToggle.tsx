import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

import { Switch } from '@/components/ui/switch'

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return (
    <div className="flex items-center justify-between rounded-lg px-2.5 py-2">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
        {isDark ? 'Karanlık Mod' : 'Aydınlık Mod'}
      </span>
      <Switch
        checked={isDark}
        onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
        aria-label="Temayı değiştir"
      />
    </div>
  )
}

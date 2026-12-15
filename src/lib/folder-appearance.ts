import {
  BookOpen,
  Briefcase,
  Code2,
  Folder,
  Heart,
  Home,
  Lightbulb,
  Star,
  type LucideIcon,
} from 'lucide-react'

export const FOLDER_ICONS: Array<{ id: string; icon: LucideIcon }> = [
  { id: 'folder', icon: Folder },
  { id: 'briefcase', icon: Briefcase },
  { id: 'book-open', icon: BookOpen },
  { id: 'lightbulb', icon: Lightbulb },
  { id: 'home', icon: Home },
  { id: 'star', icon: Star },
  { id: 'code', icon: Code2 },
  { id: 'heart', icon: Heart },
]

export const FOLDER_COLORS: Array<{
  id: string
  dotClass: string
  iconClass: string
}> = [
  { id: 'default', dotClass: 'bg-muted-foreground/50', iconClass: 'text-muted-foreground' },
  { id: 'blue', dotClass: 'bg-blue-500', iconClass: 'text-blue-500' },
  { id: 'emerald', dotClass: 'bg-emerald-500', iconClass: 'text-emerald-500' },
  { id: 'amber', dotClass: 'bg-amber-500', iconClass: 'text-amber-500' },
  { id: 'rose', dotClass: 'bg-rose-500', iconClass: 'text-rose-500' },
  { id: 'violet', dotClass: 'bg-violet-500', iconClass: 'text-violet-500' },
  { id: 'cyan', dotClass: 'bg-cyan-500', iconClass: 'text-cyan-500' },
]

export function getFolderIcon(iconId?: string): LucideIcon {
  return FOLDER_ICONS.find((entry) => entry.id === iconId)?.icon ?? Folder
}

export function getFolderIconColorClass(colorId?: string): string {
  return (
    FOLDER_COLORS.find((entry) => entry.id === colorId)?.iconClass ??
    'text-muted-foreground'
  )
}

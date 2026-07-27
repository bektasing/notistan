import {
  Bold,
  Heading2,
  Highlighter,
  ImagePlus,
  Italic,
  List,
  LoaderCircle,
  Redo2,
  Table as TableIcon,
  Undo2,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

interface EditorToolbarProps {
  onCommand: (command: string, value?: string) => void
  onInsertImageClick: () => void
  uploadingImage: boolean
}

const HISTORY_TOOLS = [
  { command: 'undo', icon: Undo2, label: 'Geri Al' },
  { command: 'redo', icon: Redo2, label: 'İleri Al' },
] as const

const FORMAT_TOOLS = [
  { command: 'bold', icon: Bold, label: 'Kalın' },
  { command: 'italic', icon: Italic, label: 'İtalik' },
  { command: 'insertUnorderedList', icon: List, label: 'Liste' },
] as const

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  spin,
}: {
  icon: typeof Bold
  label: string
  onClick: () => void
  disabled?: boolean
  spin?: boolean
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon className={spin ? 'animate-spin' : undefined} />
    </Button>
  )
}

export function EditorToolbar({
  onCommand,
  onInsertImageClick,
  uploadingImage,
}: EditorToolbarProps) {
  return (
    <div className="flex items-center gap-1 px-2 py-1.5">
      {HISTORY_TOOLS.map(({ command, icon, label }) => (
        <ToolbarButton
          key={command}
          icon={icon}
          label={label}
          onClick={() => onCommand(command)}
        />
      ))}
      <Separator orientation="vertical" className="mx-1 h-5" />
      {FORMAT_TOOLS.map(({ command, icon, label }) => (
        <ToolbarButton
          key={command}
          icon={icon}
          label={label}
          onClick={() => onCommand(command)}
        />
      ))}
      <ToolbarButton
        icon={Heading2}
        label="Başlık"
        onClick={() => onCommand('formatBlock', 'h2')}
      />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <ToolbarButton
        icon={Highlighter}
        label="Metin Vurgula"
        onClick={() => onCommand('hiliteColor', '#fef08a')}
      />
      <ToolbarButton
        icon={TableIcon}
        label="Tablo Ekle"
        onClick={() => onCommand('insertTable')}
      />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <ToolbarButton
        icon={uploadingImage ? LoaderCircle : ImagePlus}
        label="Görsel Ekle"
        onClick={onInsertImageClick}
        disabled={uploadingImage}
        spin={uploadingImage}
      />
    </div>
  )
}

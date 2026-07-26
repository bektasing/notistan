import { Bold, Heading2, Italic, List } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface EditorToolbarProps {
  onCommand: (command: string, value?: string) => void
}

const FORMAT_TOOLS = [
  { command: 'bold', icon: Bold, label: 'Kalın' },
  { command: 'italic', icon: Italic, label: 'İtalik' },
  { command: 'insertUnorderedList', icon: List, label: 'Liste' },
] as const

export function EditorToolbar({ onCommand }: EditorToolbarProps) {
  return (
    <div className="flex items-center gap-1 px-2 py-1.5">
      {FORMAT_TOOLS.map(({ command, icon: Icon, label }) => (
        <Button
          key={command}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onCommand(command)}
        >
          <Icon />
        </Button>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Başlık"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onCommand('formatBlock', 'h2')}
      >
        <Heading2 />
      </Button>
    </div>
  )
}

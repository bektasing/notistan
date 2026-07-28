import { useStore } from '@/store/useStore'
import { NoteEditor } from '@/components/editor/NoteEditor'

interface NotesSectionProps {
  groupId: string
}

export function NotesSection({ groupId }: NotesSectionProps) {
  const notes = useStore((s) => s.notes)
  const activeItemId = useStore((s) => s.activeItemId)

  const activeNote = notes.find((n) => n.id === activeItemId && n.groupId === groupId) ?? null

  return (
    <div className="flex flex-1 overflow-hidden">
      <NoteEditor note={activeNote} />
    </div>
  )
}

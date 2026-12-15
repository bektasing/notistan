import { useStore } from '@/store/useStore'
import { NoteEditor } from '@/components/editor/NoteEditor'

interface NotesSectionProps {
  groupId: string | null
}

export function NotesSection({ groupId }: NotesSectionProps) {
  const notes = useStore((s) => s.notes)
  const activeItemId = useStore((s) => s.activeItemId)
  const updateNote = useStore((s) => s.updateNote)
  const addNoteTag = useStore((s) => s.addNoteTag)
  const removeNoteTag = useStore((s) => s.removeNoteTag)
  const togglePinNote = useStore((s) => s.togglePinNote)

  const activeNote =
    notes.find((n) => n.id === activeItemId && (groupId === null ? true : n.groupId === groupId)) ??
    null

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <NoteEditor
        note={activeNote}
        actions={{
          updateContent: (id, content, title) => updateNote(id, content, title),
          addTag: addNoteTag,
          removeTag: removeNoteTag,
          togglePin: togglePinNote,
        }}
      />
    </div>
  )
}

import { useEffect } from 'react'
import { Plus, Trash2 } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn, stripHtml } from '@/lib/utils'
import { NoteEditor } from '@/components/editor/NoteEditor'

interface NotesSectionProps {
  groupId: string
}

export function NotesSection({ groupId }: NotesSectionProps) {
  const allNotes = useStore((s) => s.notes)
  const activeItemId = useStore((s) => s.activeItemId)
  const addNote = useStore((s) => s.addNote)
  const deleteNote = useStore((s) => s.deleteNote)
  const setActiveItem = useStore((s) => s.setActiveItem)

  const notes = allNotes.filter((n) => n.groupId === groupId)
  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt)
  const activeNote = sorted.find((n) => n.id === activeItemId) ?? null

  useEffect(() => {
    if (!activeNote && sorted.length > 0) {
      setActiveItem(sorted[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId, activeItemId, notes.length])

  const handleAddNote = () => {
    addNote(groupId, 'Yeni Not')
    const created = useStore
      .getState()
      .notes.filter((n) => n.groupId === groupId)
      .at(-1)
    if (created) setActiveItem(created.id)
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex w-64 shrink-0 flex-col border-r border-border">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-xs font-medium text-muted-foreground">
            Notlar
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Yeni not"
            onClick={handleAddNote}
          >
            <Plus />
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="flex flex-col gap-0.5 p-2">
            {sorted.map((note) => (
              <div
                key={note.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveItem(note.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setActiveItem(note.id)
                  }
                }}
                className={cn(
                  'group flex cursor-pointer flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted',
                  note.id === activeItemId && 'bg-muted',
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="line-clamp-1 text-sm font-medium">
                    {note.title || 'Başlıksız not'}
                  </span>
                  <button
                    type="button"
                    aria-label="Notu sil"
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteNote(note.id)
                    }}
                    className="shrink-0 rounded-md p-1 opacity-0 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <span className="line-clamp-1 text-xs text-muted-foreground">
                  {stripHtml(note.content) || 'Boş not'}
                </span>
              </div>
            ))}
            {sorted.length === 0 && (
              <p className="px-2.5 py-6 text-center text-xs text-muted-foreground">
                Henüz not yok
              </p>
            )}
          </div>
        </ScrollArea>
      </div>
      <NoteEditor note={activeNote} />
    </div>
  )
}

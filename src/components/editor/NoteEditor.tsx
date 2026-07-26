import { useEffect, useRef, useState } from 'react'
import { NotebookPen } from 'lucide-react'

import type { Note } from '@/types'
import { useStore } from '@/store/useStore'
import { useDebouncedCallback } from '@/hooks/use-debounced-callback'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { EditorToolbar } from '@/components/editor/EditorToolbar'

interface NoteEditorProps {
  note: Note | null
}

export function NoteEditor({ note }: NoteEditorProps) {
  const updateNote = useStore((s) => s.updateNote)
  const contentRef = useRef<HTMLDivElement>(null)
  const [title, setTitle] = useState(note?.title ?? '')

  useEffect(() => {
    setTitle(note?.title ?? '')
    if (contentRef.current) {
      contentRef.current.innerHTML = note?.content ?? ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-sync when switching notes, not on every keystroke
  }, [note?.id])

  const debouncedSave = useDebouncedCallback(
    (nextTitle: string, nextContent: string) => {
      if (!note) return
      updateNote(note.id, nextContent, nextTitle)
    },
    400,
  )

  const handleContentInput = () => {
    debouncedSave(title, contentRef.current?.innerHTML ?? '')
  }

  const handleTitleChange = (value: string) => {
    setTitle(value)
    debouncedSave(value, contentRef.current?.innerHTML ?? '')
  }

  const handleCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value)
    contentRef.current?.focus()
    handleContentInput()
  }

  if (!note) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
        <NotebookPen className="size-8" />
        <p className="text-sm">Bir not seçin ya da yeni not oluşturun</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <EditorToolbar onCommand={handleCommand} />
      <Separator />
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-2xl px-8 py-6">
          <input
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Başlıksız not"
            className="mb-4 w-full bg-transparent text-2xl font-semibold text-foreground outline-none placeholder:text-muted-foreground"
          />
          <div
            ref={contentRef}
            contentEditable
            suppressContentEditableWarning
            onInput={handleContentInput}
            role="textbox"
            aria-multiline="true"
            className="min-h-[300px] text-sm leading-relaxed text-foreground outline-none empty:before:text-muted-foreground empty:before:content-['Yazmaya_başlayın...'] [&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:text-xl [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
          />
        </div>
      </ScrollArea>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { NotebookPen } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { uploadImage } from '@/lib/image-upload'
import { useDebouncedCallback } from '@/hooks/use-debounced-callback'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { EditorToolbar } from '@/components/editor/EditorToolbar'
import { ImageDropDialog } from '@/components/editor/ImageDropDialog'
import { TableToolbar } from '@/components/editor/TableToolbar'
import { TagBar } from '@/components/editor/TagBar'
import {
  addColumn,
  addRow,
  deleteColumn,
  deleteRow,
  deleteTable,
  getSelectedCell,
} from '@/components/editor/table-utils'

export interface NoteEditorNote {
  id: string
  title: string
  content: string
  tags?: string[]
}

export interface NoteEditorActions {
  updateContent: (id: string, content: string, title: string) => void
  addTag?: (id: string, tag: string) => void
  removeTag?: (id: string, tag: string) => void
  /** Delay before `updateContent` fires after typing stops. Pass 0 for near-instant propagation (e.g. realtime shared notes). Defaults to 400ms. */
  debounceMs?: number
}

interface NoteEditorProps {
  note: NoteEditorNote | null
  actions: NoteEditorActions
}

export function NoteEditor({ note, actions }: NoteEditorProps) {
  const session = useAuthStore((s) => s.session)
  const contentRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(note?.title ?? '')
  const [inTable, setInTable] = useState(false)
  const [imageDialogOpen, setImageDialogOpen] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)

  useEffect(() => {
    setTitle(note?.title ?? '')
    if (contentRef.current) {
      contentRef.current.innerHTML = note?.content ?? ''
    }
    setInTable(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-sync when switching notes, not on every keystroke
  }, [note?.id])

  // Pick up changes that arrive from elsewhere (cloud pull, another collaborator)
  // while this note stays open — but never while the field is actively being edited.
  useEffect(() => {
    const el = contentRef.current
    if (!el || !note) return
    if (document.activeElement === el) return
    if (el.innerHTML !== note.content) el.innerHTML = note.content
    // eslint-disable-next-line react-hooks/exhaustive-deps -- content-only sync, id changes are handled above
  }, [note?.content])

  useEffect(() => {
    if (!note) return
    if (document.activeElement === titleInputRef.current) return
    setTitle(note.title)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- title-only sync, id changes are handled above
  }, [note?.title])

  useEffect(() => {
    const handleSelectionChange = () => {
      const root = contentRef.current
      if (!root) return
      setInTable(Boolean(getSelectedCell(root)))
    }
    document.addEventListener('selectionchange', handleSelectionChange)
    return () =>
      document.removeEventListener('selectionchange', handleSelectionChange)
  }, [])

  const debouncedSave = useDebouncedCallback(
    (nextTitle: string, nextContent: string) => {
      if (!note) return
      actions.updateContent(note.id, nextContent, nextTitle)
    },
    actions.debounceMs ?? 400,
  )

  const handleContentInput = () => {
    debouncedSave(title, contentRef.current?.innerHTML ?? '')
  }

  const handleTitleChange = (value: string) => {
    setTitle(value)
    debouncedSave(value, contentRef.current?.innerHTML ?? '')
  }

  const withSelectedCell = (
    action: (cell: HTMLTableCellElement) => void,
    keepInTable = true,
  ) => {
    const root = contentRef.current
    if (!root) return
    const cell = getSelectedCell(root)
    if (!cell) return
    action(cell)
    setInTable(keepInTable && Boolean(root.contains(cell) && document.contains(cell)))
    handleContentInput()
  }

  const handleInsertImageClick = () => {
    if (!session) {
      setImageError('Görsel eklemek için önce bulut hesabınıza giriş yapın')
      return
    }
    setImageError(null)
    setImageDialogOpen(true)
  }

  const handleImageFileSelected = async (file: File) => {
    if (!session) return

    setImageError(null)
    setUploadingImage(true)
    try {
      const url = await uploadImage(file, session.user.id)
      document.execCommand(
        'insertHTML',
        false,
        `<img src="${url}" alt="" class="max-w-full rounded-lg" />`,
      )
      contentRef.current?.focus()
      handleContentInput()
      setImageDialogOpen(false)
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Görsel yüklenemedi')
    } finally {
      setUploadingImage(false)
    }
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
      <EditorToolbar
        onInsertImageClick={handleInsertImageClick}
        uploadingImage={uploadingImage}
      />
      <ImageDropDialog
        open={imageDialogOpen}
        onOpenChange={(next) => {
          setImageDialogOpen(next)
          if (!next) setImageError(null)
        }}
        onFileSelected={(file) => void handleImageFileSelected(file)}
        uploading={uploadingImage}
        error={imageError}
      />
      {imageError && !imageDialogOpen && (
        <p className="px-2 pb-1 text-xs text-destructive">{imageError}</p>
      )}
      <Separator />
      {inTable && (
        <TableToolbar
          onAddRow={() => withSelectedCell((cell) => addRow(cell))}
          onDeleteRow={() => withSelectedCell((cell) => deleteRow(cell))}
          onAddColumn={() => withSelectedCell((cell) => addColumn(cell))}
          onDeleteColumn={() => withSelectedCell((cell) => deleteColumn(cell))}
          onDeleteTable={() =>
            withSelectedCell((cell) => deleteTable(cell), false)
          }
        />
      )}
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-2xl px-8 py-6">
          <input
            ref={titleInputRef}
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Başlıksız not"
            className="mb-4 w-full bg-transparent text-2xl font-semibold text-foreground outline-none placeholder:text-muted-foreground"
          />
          {actions.addTag && actions.removeTag && (
            <TagBar
              tags={note.tags ?? []}
              onAddTag={(tag) => actions.addTag?.(note.id, tag)}
              onRemoveTag={(tag) => actions.removeTag?.(note.id, tag)}
            />
          )}
          <div
            ref={contentRef}
            contentEditable
            suppressContentEditableWarning
            onInput={handleContentInput}
            role="textbox"
            aria-multiline="true"
            className="note-editor-content min-h-[300px] text-sm leading-[28px] text-foreground outline-none empty:before:text-muted-foreground empty:before:content-['Yazmaya_başlayın...'] [&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:text-xl [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_td]:min-w-16"
          />
        </div>
      </ScrollArea>
    </div>
  )
}

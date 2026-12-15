import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import { NotebookPen } from 'lucide-react'

import { useAuthStore } from '@/store/useAuthStore'
import { uploadImage } from '@/lib/image-upload'
import { useDebouncedCallback } from '@/hooks/use-debounced-callback'
import { useTranslation } from '@/hooks/use-translation'
import { findSearchableTextRange, normalizeSearchText } from '@/lib/note-search'
import { cn, stripHtml } from '@/lib/utils'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EditorToolbar } from '@/components/editor/EditorToolbar'
import { FloatingFormatBar } from '@/components/editor/FloatingFormatBar'
import { ImageDropDialog } from '@/components/editor/ImageDropDialog'
import { TableToolbar } from '@/components/editor/TableToolbar'
import { TagBar } from '@/components/editor/TagBar'
import {
  CloudSyncStatusIcon,
  SYNC_STATUS_META,
} from '@/components/layout/CloudSyncStatus'
import {
  addColumn,
  addRow,
  deleteColumn,
  deleteRow,
  deleteTable,
  getSelectedCell,
} from '@/components/editor/table-utils'
import {
  createClipboardBoxHtml,
  dissolveClipboardBox,
  getClipboardBoxText,
  setClipboardBoxText,
  shouldBoxPastedText,
} from '@/components/editor/clipboard-box'
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  type SpeechRecognitionLike,
} from '@/lib/speech-recognition'

export interface NoteEditorNote {
  id: string
  title: string
  content: string
  tags?: string[]
  isPinned?: boolean
  updatedAt?: number | string
}

export interface NoteEditorActions {
  updateContent: (id: string, content: string, title: string) => void
  addTag?: (id: string, tag: string) => void
  removeTag?: (id: string, tag: string) => void
  togglePin?: (id: string) => void
  /** Delay before `updateContent` fires after typing stops. Pass 0 for near-instant propagation (e.g. realtime shared notes). Defaults to 400ms. */
  debounceMs?: number
}

interface NoteEditorProps {
  note: NoteEditorNote | null
  actions: NoteEditorActions
}

const CONTENT_PLACEHOLDER_CLASS: Record<string, string> = {
  tr: "empty:before:content-['Yazmaya_başlayın...']",
  en: "empty:before:content-['Start_typing...']",
  es: "empty:before:content-['Empieza_a_escribir...']",
}

export function NoteEditor({ note, actions }: NoteEditorProps) {
  const { t, language } = useTranslation()
  const session = useAuthStore((s) => s.session)
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const contentRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const editorBodyRef = useRef<HTMLDivElement>(null)
  const imageInsertionRangeRef = useRef<Range | null>(null)
  const searchNavigationTarget = useUIStore(
    (state) => state.searchNavigationTarget,
  )
  const setSearchNavigationTarget = useUIStore(
    (state) => state.setSearchNavigationTarget,
  )
  const [title, setTitle] = useState(note?.title ?? '')
  const [inTable, setInTable] = useState(false)
  const [imageDialogOpen, setImageDialogOpen] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [expandDialogOpen, setExpandDialogOpen] = useState(false)
  const [expandDraft, setExpandDraft] = useState('')
  const editingBoxRef = useRef<HTMLElement | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [dictationSupported, setDictationSupported] = useState(
    () => isSpeechRecognitionSupported() || Capacitor.isNativePlatform(),
  )
  const [dictationError, setDictationError] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const nativeSpeechListenersRef = useRef<PluginListenerHandle[]>([])
  const [voiceDialogOpen, setVoiceDialogOpen] = useState(false)
  const [voiceDraft, setVoiceDraft] = useState('')
  const voiceDraftRef = useRef('')

  const updateVoiceDraft = (value: string) => {
    voiceDraftRef.current = value
    setVoiceDraft(value)
  }

  const removeNativeSpeechListeners = async () => {
    const listeners = nativeSpeechListenersRef.current.splice(0)
    await Promise.allSettled(listeners.map((listener) => listener.remove()))
  }

  const finishDictation = () => {
    setIsListening(false)
    recognitionRef.current = null
    if (voiceDraftRef.current.trim()) setVoiceDialogOpen(true)
  }

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let cancelled = false

    void import('@capgo/capacitor-speech-recognition')
      .then(({ SpeechRecognition }) => SpeechRecognition.available())
      .then(({ available }) => {
        if (!cancelled) setDictationSupported(available)
      })
      .catch(() => {
        if (!cancelled) setDictationSupported(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setTitle(note?.title ?? '')
    if (contentRef.current) {
      contentRef.current.innerHTML = note?.content ?? ''
    }
    setInTable(false)
    voiceDraftRef.current = ''
    setVoiceDraft('')
    recognitionRef.current?.stop()
    if (
      Capacitor.isNativePlatform() &&
      nativeSpeechListenersRef.current.length > 0
    ) {
      void import('@capgo/capacitor-speech-recognition')
        .then(({ SpeechRecognition }) => SpeechRecognition.forceStop())
        .catch(() => undefined)
      void removeNativeSpeechListeners()
      setIsListening(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-sync when switching notes, not on every keystroke
  }, [note?.id])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      void removeNativeSpeechListeners()
      if (Capacitor.isNativePlatform()) {
        void import('@capgo/capacitor-speech-recognition')
          .then(({ SpeechRecognition }) => SpeechRecognition.forceStop())
          .catch(() => undefined)
      }
    }
  }, [])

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
    const target = searchNavigationTarget
    if (!note || !target || target.noteId !== note.id) return

    const frame = window.requestAnimationFrame(() => {
      if (target.area === 'title') {
        const input = titleInputRef.current
        if (input) {
          const normalizedTitle = normalizeSearchText(input.value, target.locale)
          const normalizedQuery = normalizeSearchText(
            target.query.trim(),
            target.locale,
          )
          const offset = normalizedTitle.indexOf(normalizedQuery)
          input.focus({ preventScroll: true })
          if (offset >= 0) {
            input.setSelectionRange(offset, offset + target.query.trim().length)
          }
          input.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      } else {
        const root =
          target.area === 'tag'
            ? editorBodyRef.current?.querySelector<HTMLElement>('[data-note-tags]') ??
              null
            : contentRef.current
        const range = root
          ? findSearchableTextRange(
              root,
              target.query,
              target.occurrenceIndex,
              target.locale,
            )
          : null

        if (range && root) {
          if (target.area === 'content') {
            contentRef.current?.focus({ preventScroll: true })
          }

          const selection = window.getSelection()
          selection?.removeAllRanges()
          selection?.addRange(range)

          const matchElement =
            range.startContainer.parentElement &&
            root.contains(range.startContainer.parentElement)
              ? range.startContainer.parentElement
              : root
          matchElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }

      setSearchNavigationTarget(null)
    })

    return () => window.cancelAnimationFrame(frame)
  }, [note, searchNavigationTarget, setSearchNavigationTarget])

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

  const handlePaste = (e: ReactClipboardEvent<HTMLDivElement>) => {
    const text = e.clipboardData.getData('text/plain')
    if (!shouldBoxPastedText(text)) return
    e.preventDefault()
    document.execCommand('insertHTML', false, createClipboardBoxHtml(text))
    handleContentInput()
  }

  const handleContentMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-action]')) {
      e.preventDefault()
    }
  }

  const handleContentClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    if (
      target instanceof HTMLInputElement &&
      target.type === 'checkbox' &&
      target.closest('[data-checklist-item]')
    ) {
      target.toggleAttribute('checked', target.checked)
      handleContentInput()
      return
    }

    const actionEl = target.closest('[data-action]') as HTMLElement | null
    if (!actionEl) return
    const box = actionEl.closest('[data-clipboard-box]') as HTMLElement | null
    if (!box) return
    e.preventDefault()

    if (actionEl.dataset.action === 'expand') {
      editingBoxRef.current = box
      setExpandDraft(getClipboardBoxText(box))
      setExpandDialogOpen(true)
    } else if (actionEl.dataset.action === 'embed') {
      dissolveClipboardBox(box)
      handleContentInput()
    }
  }

  const handleContentKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== ' ') return
    const selection = window.getSelection()
    if (!selection || !selection.isCollapsed || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)
    const node = range.startContainer
    if (node.nodeType !== Node.TEXT_NODE) return

    const textBefore = (node.textContent ?? '').slice(0, range.startOffset)
    if (textBefore === '-' || textBefore === '*') {
      e.preventDefault()
      const deleteRange = document.createRange()
      deleteRange.setStart(node, 0)
      deleteRange.setEnd(node, range.startOffset)
      deleteRange.deleteContents()
      document.execCommand('insertUnorderedList')
      handleContentInput()
      return
    }

    if (textBefore === '[]' || textBefore === '[ ]') {
      e.preventDefault()
      const deleteRange = document.createRange()
      deleteRange.setStart(node, 0)
      deleteRange.setEnd(node, range.startOffset)
      deleteRange.deleteContents()

      const wrapper = document.createElement('div')
      wrapper.dataset.checklistItem = 'true'
      wrapper.className = 'my-0.5 flex items-start gap-2'

      const checkbox = document.createElement('input')
      checkbox.type = 'checkbox'
      checkbox.className = 'mt-1.5 size-4 shrink-0 cursor-pointer accent-primary'

      const label = document.createElement('span')
      label.className = 'flex-1 outline-none'
      label.appendChild(document.createTextNode('\u200B'))

      wrapper.appendChild(checkbox)
      wrapper.appendChild(label)

      const insertRange = selection.getRangeAt(0)
      insertRange.insertNode(wrapper)

      const caretRange = document.createRange()
      caretRange.setStart(label.firstChild!, 1)
      caretRange.collapse(true)
      selection.removeAllRanges()
      selection.addRange(caretRange)
      handleContentInput()
    }
  }

  const handleSaveVoiceText = () => {
    if (voiceDraft.trim()) {
      contentRef.current?.focus()
      document.execCommand('insertText', false, `${voiceDraft.trim()} `)
      handleContentInput()
    }
    updateVoiceDraft('')
    setVoiceDialogOpen(false)
  }

  const handleSaveExpandedText = () => {
    if (editingBoxRef.current) {
      setClipboardBoxText(editingBoxRef.current, expandDraft)
      handleContentInput()
    }
    setExpandDialogOpen(false)
    editingBoxRef.current = null
  }

  const handleNativeDictation = async () => {
    const { SpeechRecognition } = await import(
      '@capgo/capacitor-speech-recognition'
    )

    if (isListening) {
      try {
        try {
          const lastResult = await SpeechRecognition.getLastPartialResult()
          if (lastResult.available && lastResult.text.trim()) {
            updateVoiceDraft(lastResult.text)
          }
        } catch {
          // The latest partial event still contains the usable transcript.
        }
        await SpeechRecognition.forceStop()
      } finally {
        await removeNativeSpeechListeners()
        finishDictation()
      }
      return
    }

    const locale =
      language === 'tr' ? 'tr-TR' : language === 'es' ? 'es-ES' : 'en-US'
    const { available } = await SpeechRecognition.available()
    if (!available) {
      setDictationSupported(false)
      setDictationError(t('editor.errorSpeechUnavailable'))
      return
    }

    let permission = await SpeechRecognition.checkPermissions()
    if (permission.speechRecognition !== 'granted') {
      permission = await SpeechRecognition.requestPermissions()
    }
    if (permission.speechRecognition !== 'granted') {
      setDictationError(t('editor.errorSpeechPermission'))
      return
    }

    await removeNativeSpeechListeners()
    updateVoiceDraft('')
    setDictationError(null)

    nativeSpeechListenersRef.current = [
      await SpeechRecognition.addListener('partialResults', (event) => {
        const transcript =
          event.accumulatedText ?? event.matches?.[0] ?? event.accumulated ?? ''
        if (transcript.trim()) updateVoiceDraft(transcript)
      }),
      await SpeechRecognition.addListener('listeningState', (event) => {
        if (event.status === 'stopped' || event.state === 'stopped') {
          finishDictation()
          void removeNativeSpeechListeners()
        }
      }),
      await SpeechRecognition.addListener('error', () => {
        setDictationError(t('editor.errorSpeechFailed'))
        setIsListening(false)
        void removeNativeSpeechListeners()
      }),
    ]

    setIsListening(true)
    await SpeechRecognition.start({
      language: locale,
      maxResults: 1,
      partialResults: true,
      popup: false,
      addPunctuation: true,
    })
  }

  const handleToggleDictation = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await handleNativeDictation()
      } catch {
        setIsListening(false)
        setDictationError(t('editor.errorSpeechFailed'))
        await removeNativeSpeechListeners()
      }
      return
    }

    if (isListening) {
      recognitionRef.current?.stop()
      return
    }
    const recognition = createSpeechRecognition()
    if (!recognition) {
      setDictationError(t('editor.errorSpeechUnavailable'))
      return
    }

    setDictationError(null)
    recognition.lang = language === 'tr' ? 'tr-TR' : language === 'es' ? 'es-ES' : 'en-US'
    recognition.continuous = false
    recognition.interimResults = true
    recognition.onresult = (event) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        transcript += result[0].transcript
      }
      updateVoiceDraft(transcript)
    }
    recognition.onerror = () => {
      setIsListening(false)
      setDictationError(t('editor.errorSpeechFailed'))
    }
    recognition.onend = () => {
      finishDictation()
    }

    updateVoiceDraft('')
    recognitionRef.current = recognition
    try {
      recognition.start()
      setIsListening(true)
    } catch {
      recognitionRef.current = null
      setDictationError(t('editor.errorSpeechFailed'))
    }
  }

  const handleInsertImageClick = () => {
    const root = contentRef.current
    const selection = window.getSelection()
    const selectedRange =
      root &&
      selection?.rangeCount &&
      root.contains(selection.getRangeAt(0).commonAncestorContainer)
        ? selection.getRangeAt(0).cloneRange()
        : null
    if (root && !selectedRange) {
      const endRange = document.createRange()
      endRange.selectNodeContents(root)
      endRange.collapse(false)
      imageInsertionRangeRef.current = endRange
    } else {
      imageInsertionRangeRef.current = selectedRange
    }
    setImageError(null)
    setImageDialogOpen(true)
  }

  const handleImageFileSelected = async (file: File) => {
    setImageError(null)
    setUploadingImage(true)
    try {
      const url = await uploadImage(file, session?.user.id)
      const root = contentRef.current
      if (!root) throw new Error(t('editor.errorImageInsertFailed'))

      const range = imageInsertionRangeRef.current ?? document.createRange()
      if (
        !imageInsertionRangeRef.current ||
        !root.contains(range.commonAncestorContainer)
      ) {
        range.selectNodeContents(root)
        range.collapse(false)
      }

      const image = document.createElement('img')
      image.src = url
      image.alt = ''
      image.className = 'my-3 max-w-full rounded-lg'

      const nextLine = document.createElement('br')

      range.deleteContents()
      range.insertNode(image)
      image.after(nextLine)
      range.setStartAfter(nextLine)
      range.collapse(true)

      root.focus({ preventScroll: true })
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      handleContentInput()
      image.scrollIntoView({ behavior: 'smooth', block: 'center' })
      imageInsertionRangeRef.current = null
      setImageDialogOpen(false)
    } catch (err) {
      setImageError(err instanceof Error ? err.message : t('editor.errorImageUploadFailed'))
    } finally {
      setUploadingImage(false)
    }
  }

  if (!note) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground">
        <NotebookPen className="size-8" />
        <p className="text-sm">{t('editor.selectOrCreate')}</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <EditorToolbar
        onInsertImageClick={handleInsertImageClick}
        uploadingImage={uploadingImage}
        onToggleDictation={handleToggleDictation}
        isListening={isListening}
        dictationSupported={dictationSupported}
        isPinned={Boolean(note.isPinned)}
        onTogglePin={actions.togglePin ? () => actions.togglePin?.(note.id) : undefined}
      />
      {dictationError && (
        <p role="alert" className="px-3 pb-1 text-xs text-destructive">
          {dictationError}
        </p>
      )}
      <ImageDropDialog
        open={imageDialogOpen}
        onOpenChange={(next) => {
          setImageDialogOpen(next)
          if (!next) {
            setImageError(null)
            imageInsertionRangeRef.current = null
          }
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
      <ScrollArea className="min-h-0 flex-1">
        <div
          ref={editorBodyRef}
          className="mx-auto max-w-2xl px-4 py-4 sm:px-8 sm:py-6"
        >
          <input
            ref={titleInputRef}
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder={t('editor.titlePlaceholder')}
            className="mb-4 min-h-11 w-full bg-transparent text-xl font-semibold text-foreground outline-none placeholder:text-muted-foreground sm:min-h-0 sm:text-2xl"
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
            onKeyDown={handleContentKeyDown}
            onPaste={handlePaste}
            onMouseDown={handleContentMouseDown}
            onClick={handleContentClick}
            role="textbox"
            aria-multiline="true"
            className={cn(
              "note-editor-content min-h-[300px] text-sm leading-[28px] text-foreground outline-none empty:before:text-muted-foreground [&_a]:text-primary [&_a]:underline [&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:text-xl [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_td]:min-w-16 [&_[data-checklist-item]:has(input:checked)_span]:text-muted-foreground [&_[data-checklist-item]:has(input:checked)_span]:line-through",
              CONTENT_PLACEHOLDER_CLASS[language],
            )}
          />
          <FloatingFormatBar
            containerRef={contentRef}
            onContentMutated={handleContentInput}
          />
        </div>
      </ScrollArea>

      <div className="flex items-center justify-between gap-3 border-t px-4 py-1.5 text-[11px] text-muted-foreground/80">
        <div className="flex items-center gap-2.5 truncate">
          <span>
            {t('editor.wordCount', {
              count: stripHtml(note.content)
                .trim()
                .split(/\s+/)
                .filter(Boolean).length,
            })}
          </span>
          {note.updatedAt && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {new Intl.DateTimeFormat(
                  language === 'tr' ? 'tr-TR' : language === 'es' ? 'es-ES' : 'en-US',
                  {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  },
                ).format(new Date(note.updatedAt))}
              </span>
            </>
          )}
        </div>
        {session && (
          <div className="flex shrink-0 items-center gap-1 [&_svg]:size-3">
            <CloudSyncStatusIcon status={syncStatus} />
            <span className={cn('hidden sm:inline', SYNC_STATUS_META[syncStatus].className)}>
              {t(SYNC_STATUS_META[syncStatus].labelKey)}
            </span>
          </div>
        )}
      </div>

      <Dialog
        open={voiceDialogOpen}
        onOpenChange={(next) => {
          setVoiceDialogOpen(next)
          if (!next) updateVoiceDraft('')
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('editor.voiceDialogTitle')}</DialogTitle>
            <DialogDescription>{t('editor.voiceDialogDescription')}</DialogDescription>
          </DialogHeader>
          <Textarea
            autoFocus
            value={voiceDraft}
            onChange={(e) => updateVoiceDraft(e.target.value)}
            className="min-h-[200px] resize-none"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                updateVoiceDraft('')
                setVoiceDialogOpen(false)
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button onClick={handleSaveVoiceText}>{t('common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={expandDialogOpen}
        onOpenChange={(next) => {
          setExpandDialogOpen(next)
          if (!next) editingBoxRef.current = null
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('editor.expandDialogTitle')}</DialogTitle>
            <DialogDescription>{t('editor.expandDialogDescription')}</DialogDescription>
          </DialogHeader>
          <Textarea
            autoFocus
            value={expandDraft}
            onChange={(e) => setExpandDraft(e.target.value)}
            className="min-h-[320px] font-mono text-xs"
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setExpandDialogOpen(false)
                editingBoxRef.current = null
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button onClick={handleSaveExpandedText}>{t('common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

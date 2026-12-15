import { useMemo, useState } from 'react'
import { FileText, FolderLock, MapPin, Search } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'
import {
  findNoteContentMatches,
  normalizeSearchText,
  type NoteSearchTargetArea,
} from '@/lib/note-search'
import { useSharedNotesStore } from '@/store/useSharedNotesStore'
import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'

interface NoteSearchDialogProps {
  iconOnly?: boolean
  onNavigate?: () => void
}

export function NoteSearchDialog({
  iconOnly = false,
  onNavigate,
}: NoteSearchDialogProps) {
  const { t, language } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const groups = useStore((state) => state.groups)
  const notes = useStore((state) => state.notes)
  const setActiveGroup = useStore((state) => state.setActiveGroup)
  const setActiveItem = useStore((state) => state.setActiveItem)
  const sharedNotes = useSharedNotesStore((state) => state.notes)
  const selectSharedNote = useSharedNotesStore((state) => state.selectNote)
  const selectSharedDocument = useSharedNotesStore((state) => state.selectDocument)
  const setActiveSection = useUIStore((state) => state.setActiveSection)
  const setActiveView = useUIStore((state) => state.setActiveView)
  const setActiveTagFilter = useUIStore((state) => state.setActiveTagFilter)
  const setSearchNavigationTarget = useUIStore(
    (state) => state.setSearchNavigationTarget,
  )

  const locale = language === 'tr' ? 'tr-TR' : language === 'es' ? 'es-ES' : 'en-US'
  const trimmedQuery = query.trim()
  const normalizedQuery = normalizeSearchText(trimmedQuery, locale)
  const results = useMemo(() => {
    if (!normalizedQuery) return []

    const makeResult = (
      kind: 'local' | 'shared',
      id: string,
      groupId: string | null,
      title: string,
      context: string,
      area: NoteSearchTargetArea,
      occurrenceIndex: number,
      preview: string,
      lineNumber?: number,
    ) => ({
      kind,
      id,
      groupId,
      title,
      context,
      area,
      occurrenceIndex,
      preview,
      lineNumber,
    })

    const localResults = notes
      .filter((note) => !note.deletedAt)
      .flatMap((note) => {
      const title = note.title || t('sidebar.untitledNote')
      const context =
        groups.find((group) => group.id === note.groupId)?.name ??
        t('search.localNote')
      const result = []

      if (normalizeSearchText(note.title, locale).includes(normalizedQuery)) {
        result.push(
          makeResult(
            'local',
            note.id,
            note.groupId,
            title,
            context,
            'title',
            0,
            note.title,
          ),
        )
      }

      for (const match of findNoteContentMatches(
        note.content,
        trimmedQuery,
        locale,
      )) {
        result.push(
          makeResult(
            'local',
            note.id,
            note.groupId,
            title,
            context,
            'content',
            match.occurrenceIndex,
            match.preview,
            match.lineNumber,
          ),
        )
      }

      let tagOccurrenceIndex = 0
      for (const tag of note.tags ?? []) {
        const normalizedTag = normalizeSearchText(tag, locale)
        let matchCount = 0
        let fromIndex = 0
        while (fromIndex <= normalizedTag.length - normalizedQuery.length) {
          const offset = normalizedTag.indexOf(normalizedQuery, fromIndex)
          if (offset === -1) break
          matchCount += 1
          fromIndex = offset + Math.max(normalizedQuery.length, 1)
        }
        if (matchCount === 0) continue
        result.push(
          makeResult(
            'local',
            note.id,
            note.groupId,
            title,
            context,
            'tag',
            tagOccurrenceIndex,
            tag,
          ),
        )
        tagOccurrenceIndex += matchCount
      }

      return result
    })

    const sharedResults = sharedNotes.flatMap((folder) =>
      folder.documents.flatMap((document) => {
        const title = document.title || t('sidebar.untitledNote')
        const context = folder.title || t('sidebar.untitledSharedNote')
        const result = []

        if (normalizeSearchText(document.title, locale).includes(normalizedQuery)) {
          result.push(
            makeResult(
              'shared',
              document.id,
              folder.id,
              title,
              context,
              'title',
              0,
              document.title,
            ),
          )
        }

        for (const match of findNoteContentMatches(
          document.content,
          trimmedQuery,
          locale,
        )) {
          result.push(
            makeResult(
              'shared',
              document.id,
              folder.id,
              title,
              context,
              'content',
              match.occurrenceIndex,
              match.preview,
              match.lineNumber,
            ),
          )
        }

        return result
      }),
    )

    return [...localResults, ...sharedResults].slice(0, 50)
  }, [
    groups,
    locale,
    normalizedQuery,
    notes,
    sharedNotes,
    t,
    trimmedQuery,
  ])

  const closeAndNavigate = () => {
    setOpen(false)
    setQuery('')
    onNavigate?.()
  }

  return (
    <>
      <Button
        variant="ghost"
        className={iconOnly ? 'w-full justify-center px-0' : 'w-full justify-start'}
        aria-label={t('search.open')}
        title={t('search.open')}
        onClick={() => setOpen(true)}
      >
        <Search data-icon={iconOnly ? undefined : 'inline-start'} />
        {!iconOnly && t('search.open')}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQuery('')
        }}
      >
        <DialogContent className="max-w-xl gap-4 p-0">
          <DialogHeader className="px-4 pt-4 pr-14 sm:px-5 sm:pt-5 sm:pr-14">
            <DialogTitle>{t('search.title')}</DialogTitle>
            <DialogDescription>{t('search.description')}</DialogDescription>
          </DialogHeader>

          <div className="px-4 sm:px-5">
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('search.placeholder')}
              aria-label={t('search.placeholder')}
            />
          </div>

          <ScrollArea className="max-h-[min(55dvh,28rem)] border-t">
            <div className="flex flex-col gap-1 p-2">
              {!normalizedQuery && (
                <div className="flex min-h-40 flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
                  <Search className="size-6" />
                  <p className="text-sm">{t('search.startHint')}</p>
                </div>
              )}

              {normalizedQuery && results.length === 0 && (
                <div className="flex min-h-40 flex-col items-center justify-center gap-2 px-4 text-center text-muted-foreground">
                  <FileText className="size-6" />
                  <p className="text-sm">{t('search.noResults')}</p>
                </div>
              )}

              {results.map((result) => {
                const Icon = result.kind === 'shared' ? FolderLock : FileText

                return (
                  <button
                    key={`${result.kind}:${result.id}:${result.area}:${result.occurrenceIndex}`}
                    type="button"
                    className="flex min-h-16 w-full items-center gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                    onClick={() => {
                      setActiveTagFilter(null)
                      setActiveView('notes')
                      if (result.kind === 'shared' && result.groupId) {
                        setActiveItem(null)
                        setActiveSection('shared-notes')
                        selectSharedDocument(result.groupId, result.id)
                      } else {
                        selectSharedNote(null)
                        setActiveSection('groups')
                        setActiveGroup(result.groupId)
                        setActiveItem(result.id)
                      }
                      setSearchNavigationTarget({
                        noteId: result.id,
                        area: result.area,
                        query: trimmedQuery,
                        occurrenceIndex: result.occurrenceIndex,
                        locale,
                        requestId: crypto.randomUUID(),
                      })
                      closeAndNavigate()
                    }}
                  >
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{result.title}</span>
                        <span className="flex max-w-32 shrink-0 items-center gap-1 truncate rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                          <MapPin className="size-3 shrink-0" />
                          {result.area === 'content'
                            ? t('search.line', { line: result.lineNumber ?? 1 })
                            : result.area === 'title'
                              ? t('search.inTitle')
                              : t('search.inTag')}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {result.preview || t('search.emptyNote')}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-muted-foreground/80">
                        {result.context}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  )
}

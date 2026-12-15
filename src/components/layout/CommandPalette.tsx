import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { Archive, FileText, ListTodo, Moon, SquarePen, Users2 } from 'lucide-react'

import type { Note, Todo } from '@/types'
import { useStore } from '@/store/useStore'
import { useSharedNotesStore } from '@/store/useSharedNotesStore'
import { useUIStore } from '@/store/useUIStore'
import { useTranslation } from '@/hooks/use-translation'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { stripHtml } from '@/lib/utils'

export function CommandPalette() {
  const { t } = useTranslation()
  const { resolvedTheme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const addNote = useStore((s) => s.addNote)
  const setActiveGroup = useStore((s) => s.setActiveGroup)
  const setActiveItem = useStore((s) => s.setActiveItem)
  const sharedNotes = useSharedNotesStore((s) => s.notes)
  const selectSharedNote = useSharedNotesStore((s) => s.selectNote)
  const selectSharedDocument = useSharedNotesStore((s) => s.selectDocument)
  const setActiveView = useUIStore((s) => s.setActiveView)
  const setActiveSection = useUIStore((s) => s.setActiveSection)
  const setActiveTagFilter = useUIStore((s) => s.setActiveTagFilter)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const visibleNotes = notes.filter((note) => !note.deletedAt)
  const sharedDocuments = sharedNotes.flatMap((folder) =>
    folder.documents.map((doc) => ({
      folderId: folder.id,
      folderTitle: folder.title || t('sidebar.untitledSharedNote'),
      doc,
    })),
  )

  const handleSelectNote = (note: Note) => {
    selectSharedNote(null)
    setActiveSection('groups')
    setActiveTagFilter(null)
    setActiveGroup(note.groupId)
    setActiveView('notes')
    setActiveItem(note.id)
    setOpen(false)
  }

  const handleSelectTodo = (todo: Todo) => {
    selectSharedNote(null)
    setActiveSection('groups')
    setActiveTagFilter(null)
    setActiveGroup(todo.groupId)
    setActiveView('todos')
    setActiveItem(todo.id)
    setOpen(false)
  }

  const handleSelectSharedDoc = (folderId: string, docId: string) => {
    setActiveItem(null)
    setActiveTagFilter(null)
    setActiveSection('shared-notes')
    setActiveView('notes')
    selectSharedDocument(folderId, docId)
    setOpen(false)
  }

  const handleCreateQuickNote = () => {
    const id = addNote(null, t('sidebar.newNoteTitle'))
    selectSharedNote(null)
    setActiveSection('groups')
    setActiveTagFilter(null)
    setActiveGroup(null)
    setActiveView('notes')
    setActiveItem(id)
    setOpen(false)
  }

  const handleToggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
    setOpen(false)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={t('palette.title')}
      description={t('palette.description')}
    >
      <Command>
        <CommandInput placeholder={t('palette.placeholder')} />
        <CommandList>
          <CommandEmpty>{t('palette.noResults')}</CommandEmpty>
          <CommandGroup heading={t('palette.actionsGroup')}>
            <CommandItem
              value={`new quick note ${t('palette.newQuickNote')}`}
              onSelect={handleCreateQuickNote}
            >
              <SquarePen />
              <span>{t('palette.newQuickNote')}</span>
            </CommandItem>
            <CommandItem
              value={`theme dark light ${t('palette.toggleTheme')}`}
              onSelect={handleToggleTheme}
            >
              <Moon />
              <span>{t('palette.toggleTheme')}</span>
            </CommandItem>
          </CommandGroup>
          {visibleNotes.length > 0 && (
            <CommandGroup heading={t('common.notesTab')}>
              {visibleNotes.map((note) => {
                const snippet = stripHtml(note.content)
                return (
                  <CommandItem
                    key={note.id}
                    value={`${note.title} ${snippet}`}
                    onSelect={() => handleSelectNote(note)}
                  >
                    {note.archivedAt ? <Archive /> : <FileText />}
                    <div className="flex flex-col overflow-hidden">
                      <span className="truncate">
                        {note.title || t('sidebar.untitledNote')}
                      </span>
                      {snippet && (
                        <span className="truncate text-xs text-muted-foreground">
                          {snippet}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          )}
          {sharedDocuments.length > 0 && (
            <CommandGroup heading={t('palette.sharedNotesGroup')}>
              {sharedDocuments.map(({ folderId, folderTitle, doc }) => {
                const snippet = stripHtml(doc.content)
                return (
                  <CommandItem
                    key={doc.id}
                    value={`${folderTitle} ${doc.title} ${snippet}`}
                    onSelect={() => handleSelectSharedDoc(folderId, doc.id)}
                  >
                    <Users2 />
                    <div className="flex flex-col overflow-hidden">
                      <span className="truncate">
                        {doc.title || t('sidebar.untitledNote')}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {folderTitle}
                      </span>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          )}
          {todos.length > 0 && (
            <CommandGroup heading={t('common.tasksTab')}>
              {todos.map((todo) => (
                <CommandItem
                  key={todo.id}
                  value={todo.text}
                  onSelect={() => handleSelectTodo(todo)}
                >
                  <ListTodo />
                  <span className="truncate">{todo.text}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}

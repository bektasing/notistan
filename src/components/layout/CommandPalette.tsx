import { useEffect, useState } from 'react'
import { FileText, ListTodo } from 'lucide-react'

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
  const [open, setOpen] = useState(false)
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const setActiveGroup = useStore((s) => s.setActiveGroup)
  const setActiveItem = useStore((s) => s.setActiveItem)
  const selectSharedNote = useSharedNotesStore((s) => s.selectNote)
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
          {notes.length > 0 && (
            <CommandGroup heading={t('common.notesTab')}>
              {notes.map((note) => {
                const snippet = stripHtml(note.content)
                return (
                  <CommandItem
                    key={note.id}
                    value={`${note.title} ${snippet}`}
                    onSelect={() => handleSelectNote(note)}
                  >
                    <FileText />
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

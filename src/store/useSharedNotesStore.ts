import { create } from 'zustand'
import type { RealtimeChannel } from '@supabase/supabase-js'

import { supabase } from '@/lib/supabase'
import { translate } from '@/lib/i18n'
import { useUIStore } from '@/store/useUIStore'
import type { SharedNote, Todo, TodoStatus } from '@/types'
import {
  MAX_COLLABORATORS,
  type SharedNoteRow,
  createSharedNote,
  deleteSharedNote,
  listSharedNotes,
  mapSharedNoteRow,
  persistSharedNoteContent,
  persistSharedNoteTodos,
  renameSharedNote,
  setCollaborators,
} from '@/lib/shared-notes'

const CONTENT_DEBOUNCE_MS = 600
const TODOS_DEBOUNCE_MS = 500

function t(key: string, vars?: Record<string, string | number>): string {
  return translate(useUIStore.getState().language, key, vars)
}

interface SharedNotesState {
  notes: SharedNote[]
  loading: boolean
  error: string | null
  activeNoteId: string | null
  activeContent: string
  activeTodos: Todo[]
  contentDirty: boolean
  todosDirty: boolean
  saving: boolean
  fetchNotes: () => Promise<void>
  createNote: (ownerId: string, title: string) => Promise<void>
  selectNote: (id: string | null) => void
  updateActiveContent: (content: string) => void
  renameActiveNote: (title: string) => Promise<void>
  inviteCollaborator: (email: string) => Promise<void>
  removeCollaborator: (email: string) => Promise<void>
  deleteNote: (id: string) => Promise<void>
  reset: () => void
  addTodo: (text: string) => void
  deleteTodo: (id: string) => void
  moveTodoStatus: (id: string, status: TodoStatus) => void
  reorderTodos: (status: TodoStatus, orderedIds: string[]) => void
  addSubtask: (todoId: string, text: string) => void
  toggleSubtask: (todoId: string, subtaskId: string) => void
  deleteSubtask: (todoId: string, subtaskId: string) => void
  updateTodoDetails: (todoId: string, details: string) => void
  setTodoCoverImage: (todoId: string, url: string | null) => void
}

let channel: RealtimeChannel | null = null
let contentPersistTimer: ReturnType<typeof setTimeout> | null = null
let todosPersistTimer: ReturnType<typeof setTimeout> | null = null

function teardownChannel() {
  if (channel) {
    void channel.unsubscribe()
    channel = null
  }
  if (contentPersistTimer) {
    clearTimeout(contentPersistTimer)
    contentPersistTimer = null
  }
  if (todosPersistTimer) {
    clearTimeout(todosPersistTimer)
    todosPersistTimer = null
  }
}

export const useSharedNotesStore = create<SharedNotesState>()((set, get) => {
  const scheduleContentPersist = (noteId: string) => {
    if (contentPersistTimer) clearTimeout(contentPersistTimer)
    contentPersistTimer = setTimeout(() => {
      const content = get().activeContent
      persistSharedNoteContent(noteId, content)
        .then(() => {
          set((state) => ({
            contentDirty: false,
            saving: state.todosDirty,
            notes: state.notes.map((n) => (n.id === noteId ? { ...n, content } : n)),
          }))
        })
        .catch((err) => {
          set({
            contentDirty: false,
            saving: get().todosDirty,
            error: err instanceof Error ? err.message : t('sharedNotes.errorSaveContentFailed'),
          })
        })
    }, CONTENT_DEBOUNCE_MS)
  }

  const scheduleTodosPersist = (noteId: string) => {
    if (todosPersistTimer) clearTimeout(todosPersistTimer)
    todosPersistTimer = setTimeout(() => {
      const todos = get().activeTodos
      persistSharedNoteTodos(noteId, todos)
        .then(() => {
          set((state) => ({
            todosDirty: false,
            saving: state.contentDirty,
            notes: state.notes.map((n) => (n.id === noteId ? { ...n, todos } : n)),
          }))
        })
        .catch((err) => {
          set({
            todosDirty: false,
            saving: get().contentDirty,
            error: err instanceof Error ? err.message : t('sharedNotes.errorSaveTodosFailed'),
          })
        })
    }, TODOS_DEBOUNCE_MS)
  }

  const mutateActiveTodos = (mapper: (todos: Todo[]) => Todo[]) => {
    const { activeNoteId } = get()
    if (!activeNoteId) return
    set((state) => ({ activeTodos: mapper(state.activeTodos), todosDirty: true, saving: true }))
    scheduleTodosPersist(activeNoteId)
  }

  return {
    notes: [],
    loading: false,
    error: null,
    activeNoteId: null,
    activeContent: '',
    activeTodos: [],
    contentDirty: false,
    todosDirty: false,
    saving: false,

    fetchNotes: async () => {
      if (!supabase) return
      set({ loading: true, error: null })
      try {
        const notes = await listSharedNotes()
        set({ notes, loading: false })
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : t('sharedNotes.errorLoadFailed'),
        })
      }
    },

    selectNote: (id) => {
      teardownChannel()
      if (!id || !supabase) {
        set({
          activeNoteId: null,
          activeContent: '',
          activeTodos: [],
          contentDirty: false,
          todosDirty: false,
          saving: false,
        })
        return
      }
      const note = get().notes.find((n) => n.id === id)
      set({
        activeNoteId: id,
        activeContent: note?.content ?? '',
        activeTodos: note?.todos ?? [],
        contentDirty: false,
        todosDirty: false,
        saving: false,
      })

      channel = supabase
        .channel(`shared_note_db:${id}`)
        .on<SharedNoteRow>(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'shared_notes', filter: `id=eq.${id}` },
          (payload) => {
            const updated = mapSharedNoteRow(payload.new)
            set((state) => ({
              notes: state.notes.map((n) => (n.id === id ? updated : n)),
            }))
            if (get().activeNoteId !== id) return
            if (!get().contentDirty && updated.content !== get().activeContent) {
              set({ activeContent: updated.content })
            }
            if (
              !get().todosDirty &&
              JSON.stringify(updated.todos) !== JSON.stringify(get().activeTodos)
            ) {
              set({ activeTodos: updated.todos })
            }
          },
        )
        .on<SharedNoteRow>(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: 'shared_notes', filter: `id=eq.${id}` },
          () => {
            set((state) => ({
              notes: state.notes.filter((n) => n.id !== id),
              activeNoteId: state.activeNoteId === id ? null : state.activeNoteId,
              activeContent: state.activeNoteId === id ? '' : state.activeContent,
              activeTodos: state.activeNoteId === id ? [] : state.activeTodos,
            }))
          },
        )
        .subscribe()
    },

    updateActiveContent: (content) => {
      const { activeNoteId } = get()
      if (!activeNoteId) return
      set({ activeContent: content, contentDirty: true, saving: true })
      scheduleContentPersist(activeNoteId)
    },

    renameActiveNote: async (title) => {
      const { activeNoteId } = get()
      if (!activeNoteId) return
      const trimmed = title.trim() || t('sidebar.untitledSharedNote')
      set((state) => ({
        notes: state.notes.map((n) => (n.id === activeNoteId ? { ...n, title: trimmed } : n)),
      }))
      try {
        await renameSharedNote(activeNoteId, trimmed)
      } catch (err) {
        set({ error: err instanceof Error ? err.message : t('sharedNotes.errorRenameFailed') })
      }
    },

    createNote: async (ownerId, title) => {
      try {
        const note = await createSharedNote(ownerId, title)
        set((state) => ({ notes: [note, ...state.notes] }))
        get().selectNote(note.id)
      } catch (err) {
        set({ error: err instanceof Error ? err.message : t('sharedNotes.errorCreateFailed') })
      }
    },

    inviteCollaborator: async (email) => {
      const { activeNoteId, notes } = get()
      if (!activeNoteId) return
      const note = notes.find((n) => n.id === activeNoteId)
      if (!note) return
      const trimmed = email.trim().toLowerCase()
      if (!trimmed || note.collaborators.includes(trimmed)) return
      if (note.collaborators.length >= MAX_COLLABORATORS) {
        set({ error: t('sharedNotes.errorMaxCollaborators', { max: MAX_COLLABORATORS }) })
        return
      }
      const next = [...note.collaborators, trimmed]
      try {
        await setCollaborators(activeNoteId, next)
        set((state) => ({
          notes: state.notes.map((n) => (n.id === activeNoteId ? { ...n, collaborators: next } : n)),
        }))
      } catch (err) {
        set({ error: err instanceof Error ? err.message : t('sharedNotes.errorInviteFailed') })
      }
    },

    removeCollaborator: async (email) => {
      const { activeNoteId, notes } = get()
      if (!activeNoteId) return
      const note = notes.find((n) => n.id === activeNoteId)
      if (!note) return
      const next = note.collaborators.filter((c) => c !== email)
      try {
        await setCollaborators(activeNoteId, next)
        set((state) => ({
          notes: state.notes.map((n) => (n.id === activeNoteId ? { ...n, collaborators: next } : n)),
        }))
      } catch (err) {
        set({ error: err instanceof Error ? err.message : t('sharedNotes.errorRemoveFailed') })
      }
    },

    deleteNote: async (id) => {
      try {
        await deleteSharedNote(id)
        teardownChannel()
        set((state) => ({
          notes: state.notes.filter((n) => n.id !== id),
          activeNoteId: state.activeNoteId === id ? null : state.activeNoteId,
          activeContent: state.activeNoteId === id ? '' : state.activeContent,
          activeTodos: state.activeNoteId === id ? [] : state.activeTodos,
        }))
      } catch (err) {
        set({ error: err instanceof Error ? err.message : t('sharedNotes.errorDeleteFailed') })
      }
    },

    reset: () => {
      teardownChannel()
      set({
        notes: [],
        loading: false,
        error: null,
        activeNoteId: null,
        activeContent: '',
        activeTodos: [],
        contentDirty: false,
        todosDirty: false,
        saving: false,
      })
    },

    addTodo: (text) => {
      const { activeNoteId } = get()
      mutateActiveTodos((todos) => [
        ...todos,
        {
          id: crypto.randomUUID(),
          groupId: activeNoteId ?? '',
          text,
          isCompleted: false,
          createdAt: Date.now(),
          status: 'todo',
          subtasks: [],
          details: '',
          startedAt: null,
        },
      ])
    },

    deleteTodo: (id) => {
      mutateActiveTodos((todos) => todos.filter((todo) => todo.id !== id))
    },

    moveTodoStatus: (id, status) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) => {
          if (todo.id !== id || todo.status === status) return todo
          return {
            ...todo,
            status,
            isCompleted: status === 'done',
            startedAt: status === 'in-progress' ? Date.now() : null,
          }
        }),
      )
    },

    reorderTodos: (status, orderedIds) => {
      mutateActiveTodos((todos) => {
        const position = new Map(orderedIds.map((id, index) => [id, index]))
        const rest = todos.filter((todo) => todo.status !== status)
        const column = todos
          .filter((todo) => todo.status === status)
          .sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0))
        return [...rest, ...column]
      })
    },

    addSubtask: (todoId, text) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) =>
          todo.id === todoId
            ? {
                ...todo,
                subtasks: [
                  ...todo.subtasks,
                  { id: crypto.randomUUID(), text, isCompleted: false },
                ],
              }
            : todo,
        ),
      )
    },

    toggleSubtask: (todoId, subtaskId) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) =>
          todo.id === todoId
            ? {
                ...todo,
                subtasks: todo.subtasks.map((subtask) =>
                  subtask.id === subtaskId
                    ? { ...subtask, isCompleted: !subtask.isCompleted }
                    : subtask,
                ),
              }
            : todo,
        ),
      )
    },

    deleteSubtask: (todoId, subtaskId) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) =>
          todo.id === todoId
            ? { ...todo, subtasks: todo.subtasks.filter((subtask) => subtask.id !== subtaskId) }
            : todo,
        ),
      )
    },

    updateTodoDetails: (todoId, details) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) => (todo.id === todoId ? { ...todo, details } : todo)),
      )
    },

    setTodoCoverImage: (todoId, url) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) => (todo.id === todoId ? { ...todo, coverImage: url ?? undefined } : todo)),
      )
    },
  }
})

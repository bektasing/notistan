import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { AppState, Group, Note } from '@/types'

export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      groups: [],
      notes: [],
      todos: [],
      activeGroupId: null,
      activeItemId: null,

      addGroup: (name, icon, color) => {
        const id = crypto.randomUUID()
        const now = Date.now()
        set((state) => ({
          groups: [
            ...state.groups,
            {
              id,
              name,
              icon,
              color,
              createdAt: now,
              updatedAt: now,
            },
          ],
        }))
        return id
      },

      renameGroup: (id, name) => {
        const trimmed = name.trim()
        if (!trimmed) return
        set((state) => ({
          groups: state.groups.map((group) =>
            group.id === id
              ? { ...group, name: trimmed, updatedAt: Date.now() }
              : group,
          ),
        }))
      },

      updateGroupAppearance: (id, appearance) =>
        set((state) => ({
          groups: state.groups.map((group) => {
            if (group.id !== id) return group
            const next: Group = { ...group, updatedAt: Date.now() }
            if ('icon' in appearance) {
              next.icon = appearance.icon ?? undefined
            }
            if ('color' in appearance) {
              next.color = appearance.color ?? undefined
            }
            return next
          }),
        })),

      reorderGroups: (orderedIds) =>
        set((state) => {
          const position = new Map(orderedIds.map((id, index) => [id, index]))
          const sorted = [...state.groups].sort(
            (a, b) =>
              (position.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
              (position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
          )
          return { groups: sorted }
        }),

      togglePinGroup: (id) =>
        set((state) => ({
          groups: state.groups.map((group) =>
            group.id === id
              ? { ...group, isPinned: !group.isPinned, updatedAt: Date.now() }
              : group,
          ),
        })),

      deleteGroup: (id) =>
        set((state) => {
          const now = Date.now()
          return {
            groups: state.groups.filter((group) => group.id !== id),
            notes: state.notes.map((note) =>
              note.groupId === id
                ? {
                    ...note,
                    groupId: null,
                    isPinned: false,
                    deletedAt: note.deletedAt ?? now,
                    updatedAt: now,
                  }
                : note,
            ),
            todos: state.todos.filter((todo) => todo.groupId !== id),
            activeGroupId: state.activeGroupId === id ? null : state.activeGroupId,
            activeItemId: state.activeGroupId === id ? null : state.activeItemId,
          }
        }),

      addNote: (groupId, title) => {
        const id = crypto.randomUUID()
        const now = Date.now()
        set((state) => ({
          notes: [
            ...state.notes,
            {
              id,
              groupId,
              title,
              content: '',
              updatedAt: now,
              isPinned: false,
              archivedAt: null,
              deletedAt: null,
            },
          ],
        }))
        return id
      },

      updateNote: (id, content, title) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? {
                  ...note,
                  content,
                  title: title ?? note.title,
                  updatedAt: Date.now(),
                }
              : note,
          ),
        })),

      moveNote: (id, targetGroupId) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? {
                  ...note,
                  groupId: targetGroupId,
                  updatedAt: Date.now(),
                }
              : note,
          ),
          activeGroupId:
            state.activeItemId === id ? targetGroupId : state.activeGroupId,
        })),

      togglePinNote: (id) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? {
                  ...note,
                  isPinned: !note.isPinned,
                  updatedAt: Date.now(),
                }
              : note,
          ),
        })),

      archiveNote: (id) =>
        set((state) => {
          const now = Date.now()
          return {
            notes: state.notes.map((note) =>
              note.id === id
                ? {
                    ...note,
                    archivedAt: now,
                    deletedAt: null,
                    isPinned: false,
                    updatedAt: now,
                  }
                : note,
            ),
            activeItemId: state.activeItemId === id ? null : state.activeItemId,
          }
        }),

      unarchiveNote: (id) =>
        set((state) => {
          const groupIds = new Set(state.groups.map((g) => g.id))
          const now = Date.now()
          return {
            notes: state.notes.map((note) =>
              note.id === id
                ? {
                    ...note,
                    groupId:
                      note.groupId && groupIds.has(note.groupId)
                        ? note.groupId
                        : null,
                    archivedAt: null,
                    updatedAt: now,
                  }
                : note,
            ),
          }
        }),

      deleteNote: (id) =>
        set((state) => {
          const now = Date.now()
          return {
            notes: state.notes.map((note) =>
              note.id === id
                ? {
                    ...note,
                    deletedAt: now,
                    isPinned: false,
                    updatedAt: now,
                  }
                : note,
            ),
            activeItemId: state.activeItemId === id ? null : state.activeItemId,
          }
        }),

      restoreNote: (id) =>
        set((state) => {
          const groupIds = new Set(state.groups.map((g) => g.id))
          const now = Date.now()
          return {
            notes: state.notes.map((note) =>
              note.id === id
                ? {
                    ...note,
                    groupId:
                      note.groupId && groupIds.has(note.groupId)
                        ? note.groupId
                        : null,
                    deletedAt: null,
                    archivedAt: null,
                    updatedAt: now,
                  }
                : note,
            ),
          }
        }),

      permanentlyDeleteNote: (id) =>
        set((state) => ({
          notes: state.notes.filter((note) => note.id !== id),
          activeItemId: state.activeItemId === id ? null : state.activeItemId,
        })),

      emptyTrash: () =>
        set((state) => {
          const trashedIds = new Set(
            state.notes.filter((note) => Boolean(note.deletedAt)).map((n) => n.id),
          )
          return {
            notes: state.notes.filter((note) => !note.deletedAt),
            activeItemId:
              state.activeItemId && trashedIds.has(state.activeItemId)
                ? null
                : state.activeItemId,
          }
        }),

      purgeExpiredTrash: (maxAgeMs = TRASH_RETENTION_MS) =>
        set((state) => {
          const cutoff = Date.now() - maxAgeMs
          const kept = state.notes.filter(
            (note) => !note.deletedAt || note.deletedAt > cutoff,
          )
          if (kept.length === state.notes.length) return state
          const keptIds = new Set(kept.map((n) => n.id))
          return {
            notes: kept,
            activeItemId:
              state.activeItemId && !keptIds.has(state.activeItemId)
                ? null
                : state.activeItemId,
          }
        }),

      addNoteTag: (id, tag) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id && !note.tags?.includes(tag)
              ? {
                  ...note,
                  tags: [...(note.tags ?? []), tag],
                  updatedAt: Date.now(),
                }
              : note,
          ),
        })),

      removeNoteTag: (id, tag) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? {
                  ...note,
                  tags: (note.tags ?? []).filter((t) => t !== tag),
                  updatedAt: Date.now(),
                }
              : note,
          ),
        })),

      addTodo: (groupId, text) =>
        set((state) => {
          const now = Date.now()
          return {
            todos: [
              ...state.todos,
              {
                id: crypto.randomUUID(),
                groupId,
                text,
                isCompleted: false,
                createdAt: now,
                updatedAt: now,
                status: 'todo',
                subtasks: [],
                details: '',
                startedAt: null,
              },
            ],
          }
        }),

      toggleTodo: (id) =>
        set((state) => ({
          todos: state.todos.map((todo) => {
            if (todo.id !== id) return todo
            const nextStatus = todo.status === 'done' ? 'todo' : 'done'
            return {
              ...todo,
              isCompleted: nextStatus === 'done',
              status: nextStatus,
              startedAt: null,
              updatedAt: Date.now(),
            }
          }),
        })),

      deleteTodo: (id) =>
        set((state) => ({
          todos: state.todos.filter((todo) => todo.id !== id),
          activeItemId: state.activeItemId === id ? null : state.activeItemId,
        })),

      reorderTodos: (groupId, status, orderedIds) =>
        set((state) => {
          const position = new Map(orderedIds.map((id, index) => [id, index]))
          const rest = state.todos.filter(
            (todo) => !(todo.groupId === groupId && todo.status === status),
          )
          const column = state.todos
            .filter((todo) => todo.groupId === groupId && todo.status === status)
            .sort(
              (a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0),
            )
          return { todos: [...rest, ...column] }
        }),

      moveTodoStatus: (id, status) =>
        set((state) => ({
          todos: state.todos.map((todo) => {
            if (todo.id !== id || todo.status === status) return todo
            return {
              ...todo,
              status,
              isCompleted: status === 'done',
              startedAt: status === 'in-progress' ? Date.now() : null,
              updatedAt: Date.now(),
            }
          }),
        })),

      addSubtask: (todoId, text) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === todoId
              ? {
                  ...todo,
                  updatedAt: Date.now(),
                  subtasks: [
                    ...todo.subtasks,
                    { id: crypto.randomUUID(), text, isCompleted: false },
                  ],
                }
              : todo,
          ),
        })),

      toggleSubtask: (todoId, subtaskId) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === todoId
              ? {
                  ...todo,
                  updatedAt: Date.now(),
                  subtasks: todo.subtasks.map((subtask) =>
                    subtask.id === subtaskId
                      ? { ...subtask, isCompleted: !subtask.isCompleted }
                      : subtask,
                  ),
                }
              : todo,
          ),
        })),

      deleteSubtask: (todoId, subtaskId) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === todoId
              ? {
                  ...todo,
                  updatedAt: Date.now(),
                  subtasks: todo.subtasks.filter(
                    (subtask) => subtask.id !== subtaskId,
                  ),
                }
              : todo,
          ),
        })),

      updateTodoDetails: (todoId, details) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === todoId
              ? { ...todo, details, updatedAt: Date.now() }
              : todo,
          ),
        })),

      setTodoCoverImage: (todoId, url) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === todoId
              ? { ...todo, coverImage: url ?? undefined, updatedAt: Date.now() }
              : todo,
          ),
        })),

      addTodoTag: (id, tag) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === id && !todo.tags?.includes(tag)
              ? {
                  ...todo,
                  tags: [...(todo.tags ?? []), tag],
                  updatedAt: Date.now(),
                }
              : todo,
          ),
        })),

      removeTodoTag: (id, tag) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === id
              ? {
                  ...todo,
                  tags: (todo.tags ?? []).filter((t) => t !== tag),
                  updatedAt: Date.now(),
                }
              : todo,
          ),
        })),

      setActiveGroup: (groupId) => set({ activeGroupId: groupId, activeItemId: null }),

      setActiveItem: (itemId) => set({ activeItemId: itemId }),
    }),
    {
      name: 'notistan-storage',
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: (persistedState) => {
        const state = persistedState as
          | ({
              notes?: Array<Partial<Note> & Record<string, unknown>>
              todos?: Array<Record<string, unknown>>
            } & Record<string, unknown>)
          | undefined
        if (Array.isArray(state?.todos)) {
          state.todos = state.todos.map((todo) => ({
            status: 'todo',
            subtasks: [],
            details: '',
            startedAt: null,
            ...todo,
          }))
        }
        if (Array.isArray(state?.notes)) {
          state.notes = state.notes.map((note) => ({
            ...note,
            groupId: note.groupId ?? null,
            isPinned: Boolean(note.isPinned),
            archivedAt: note.archivedAt ?? null,
            deletedAt: note.deletedAt ?? null,
          }))
        }
        return state
      },
      partialize: (state) => ({
        groups: state.groups,
        notes: state.notes,
        todos: state.todos,
        activeGroupId: state.activeGroupId,
        activeItemId: state.activeItemId,
      }),
    },
  ),
)

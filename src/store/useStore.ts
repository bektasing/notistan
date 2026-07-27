import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { AppState } from '@/types'

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      groups: [],
      notes: [],
      todos: [],
      activeGroupId: null,
      activeItemId: null,

      addGroup: (name, icon) =>
        set((state) => ({
          groups: [
            ...state.groups,
            {
              id: crypto.randomUUID(),
              name,
              icon,
              createdAt: Date.now(),
            },
          ],
        })),

      deleteGroup: (id) =>
        set((state) => ({
          groups: state.groups.filter((group) => group.id !== id),
          notes: state.notes.filter((note) => note.groupId !== id),
          todos: state.todos.filter((todo) => todo.groupId !== id),
          activeGroupId: state.activeGroupId === id ? null : state.activeGroupId,
          activeItemId: state.activeGroupId === id ? null : state.activeItemId,
        })),

      addNote: (groupId, title) =>
        set((state) => ({
          notes: [
            ...state.notes,
            {
              id: crypto.randomUUID(),
              groupId,
              title,
              content: '',
              updatedAt: Date.now(),
            },
          ],
        })),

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

      deleteNote: (id) =>
        set((state) => ({
          notes: state.notes.filter((note) => note.id !== id),
          activeItemId: state.activeItemId === id ? null : state.activeItemId,
        })),

      addNoteTag: (id, tag) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id && !note.tags?.includes(tag)
              ? { ...note, tags: [...(note.tags ?? []), tag] }
              : note,
          ),
        })),

      removeNoteTag: (id, tag) =>
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? { ...note, tags: (note.tags ?? []).filter((t) => t !== tag) }
              : note,
          ),
        })),

      addTodo: (groupId, text) =>
        set((state) => ({
          todos: [
            ...state.todos,
            {
              id: crypto.randomUUID(),
              groupId,
              text,
              isCompleted: false,
              createdAt: Date.now(),
              status: 'todo',
              subtasks: [],
              details: '',
              startedAt: null,
            },
          ],
        })),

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
            }
          }),
        })),

      addSubtask: (todoId, text) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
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
        })),

      toggleSubtask: (todoId, subtaskId) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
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
        })),

      deleteSubtask: (todoId, subtaskId) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === todoId
              ? {
                  ...todo,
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
            todo.id === todoId ? { ...todo, details } : todo,
          ),
        })),

      setTodoCoverImage: (todoId, url) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === todoId ? { ...todo, coverImage: url ?? undefined } : todo,
          ),
        })),

      addTodoTag: (id, tag) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === id && !todo.tags?.includes(tag)
              ? { ...todo, tags: [...(todo.tags ?? []), tag] }
              : todo,
          ),
        })),

      removeTodoTag: (id, tag) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === id
              ? { ...todo, tags: (todo.tags ?? []).filter((t) => t !== tag) }
              : todo,
          ),
        })),

      setActiveGroup: (groupId) => set({ activeGroupId: groupId, activeItemId: null }),

      setActiveItem: (itemId) => set({ activeItemId: itemId }),
    }),
    {
      name: 'notistan-storage',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      migrate: (persistedState) => {
        const state = persistedState as
          | ({ todos?: Array<Record<string, unknown>> } & Record<string, unknown>)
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

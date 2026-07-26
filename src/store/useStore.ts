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
            },
          ],
        })),

      toggleTodo: (id) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === id ? { ...todo, isCompleted: !todo.isCompleted } : todo,
          ),
        })),

      deleteTodo: (id) =>
        set((state) => ({
          todos: state.todos.filter((todo) => todo.id !== id),
          activeItemId: state.activeItemId === id ? null : state.activeItemId,
        })),

      reorderTodos: (groupId, orderedIds) =>
        set((state) => {
          const position = new Map(orderedIds.map((id, index) => [id, index]))
          const otherTodos = state.todos.filter((todo) => todo.groupId !== groupId)
          const reordered = state.todos
            .filter((todo) => todo.groupId === groupId)
            .sort(
              (a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0),
            )
          return { todos: [...otherTodos, ...reordered] }
        }),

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

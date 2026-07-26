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

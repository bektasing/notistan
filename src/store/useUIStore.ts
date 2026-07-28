import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type TodoViewMode = 'kanban' | 'table'
export type AppSection = 'groups' | 'shared-notes'

interface UIState {
  activeView: 'notes' | 'todos'
  setActiveView: (view: 'notes' | 'todos') => void
  activeTagFilter: string | null
  setActiveTagFilter: (tag: string | null) => void
  todoViewMode: TodoViewMode
  setTodoViewMode: (mode: TodoViewMode) => void
  activeSection: AppSection
  setActiveSection: (section: AppSection) => void
  authScreenOpen: boolean
  setAuthScreenOpen: (open: boolean) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      activeView: 'notes',
      setActiveView: (view) => set({ activeView: view }),
      activeTagFilter: null,
      setActiveTagFilter: (tag) => set({ activeTagFilter: tag }),
      todoViewMode: 'kanban',
      setTodoViewMode: (mode) => set({ todoViewMode: mode }),
      activeSection: 'groups',
      setActiveSection: (section) => set({ activeSection: section }),
      authScreenOpen: false,
      setAuthScreenOpen: (open) => set({ authScreenOpen: open }),
    }),
    {
      name: 'notistan-ui-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ todoViewMode: state.todoViewMode }),
    },
  ),
)

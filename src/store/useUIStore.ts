import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type AppSection = 'groups' | 'shared-notes'

interface UIState {
  activeView: 'notes' | 'todos'
  setActiveView: (view: 'notes' | 'todos') => void
  activeTagFilter: string | null
  setActiveTagFilter: (tag: string | null) => void
  activeSection: AppSection
  setActiveSection: (section: AppSection) => void
  authScreenOpen: boolean
  setAuthScreenOpen: (open: boolean) => void
  isSidebarCollapsed: boolean
  toggleSidebarCollapsed: () => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      activeView: 'notes',
      setActiveView: (view) => set({ activeView: view }),
      activeTagFilter: null,
      setActiveTagFilter: (tag) => set({ activeTagFilter: tag }),
      activeSection: 'groups',
      setActiveSection: (section) => set({ activeSection: section }),
      authScreenOpen: false,
      setAuthScreenOpen: (open) => set({ authScreenOpen: open }),
      isSidebarCollapsed: false,
      toggleSidebarCollapsed: () =>
        set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
    }),
    {
      name: 'notistan-ui-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ isSidebarCollapsed: state.isSidebarCollapsed }),
    },
  ),
)

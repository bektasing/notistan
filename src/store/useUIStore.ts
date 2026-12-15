import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Language } from '@/lib/i18n'
import type { NoteSearchTargetArea } from '@/lib/note-search'

export type AppSection = 'groups' | 'shared-notes'

export interface SearchNavigationTarget {
  noteId: string
  area: NoteSearchTargetArea
  query: string
  occurrenceIndex: number
  locale: string
  requestId: string
}

export interface AppToast {
  id: string
  message: string
  actionLabel?: string
  onAction?: () => void
}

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
  language: Language
  setLanguage: (language: Language) => void
  autoSyncEnabled: boolean
  setAutoSyncEnabled: (enabled: boolean) => void
  searchNavigationTarget: SearchNavigationTarget | null
  setSearchNavigationTarget: (target: SearchNavigationTarget | null) => void
  toast: AppToast | null
  showToast: (toast: Omit<AppToast, 'id'>) => void
  dismissToast: () => void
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
      language: 'tr',
      setLanguage: (language) => set({ language }),
      autoSyncEnabled: true,
      setAutoSyncEnabled: (autoSyncEnabled) => set({ autoSyncEnabled }),
      searchNavigationTarget: null,
      setSearchNavigationTarget: (searchNavigationTarget) =>
        set({ searchNavigationTarget }),
      toast: null,
      showToast: (toast) => set({ toast: { ...toast, id: crypto.randomUUID() } }),
      dismissToast: () => set({ toast: null }),
    }),
    {
      name: 'notistan-ui-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        isSidebarCollapsed: state.isSidebarCollapsed,
        language: state.language,
        autoSyncEnabled: state.autoSyncEnabled,
      }),
    },
  ),
)

import { create } from 'zustand'

interface UIState {
  activeView: 'notes' | 'todos'
  setActiveView: (view: 'notes' | 'todos') => void
  activeTagFilter: string | null
  setActiveTagFilter: (tag: string | null) => void
}

export const useUIStore = create<UIState>((set) => ({
  activeView: 'notes',
  setActiveView: (view) => set({ activeView: view }),
  activeTagFilter: null,
  setActiveTagFilter: (tag) => set({ activeTagFilter: tag }),
}))

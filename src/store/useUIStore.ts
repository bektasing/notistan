import { create } from 'zustand'

interface UIState {
  activeView: 'notes' | 'todos'
  setActiveView: (view: 'notes' | 'todos') => void
}

export const useUIStore = create<UIState>((set) => ({
  activeView: 'notes',
  setActiveView: (view) => set({ activeView: view }),
}))

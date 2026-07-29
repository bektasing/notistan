import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'

import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { pushToCloud, syncWithCloud } from '@/lib/sync'

export type SyncStatus = 'offline' | 'syncing' | 'synced' | 'error'

interface AuthState {
  session: Session | null
  syncStatus: SyncStatus
  authError: string | null
  passwordRecoveryActive: boolean
  signInWithPassword: (email: string, password: string) => Promise<void>
  signUpWithPassword: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
  updatePassword: (newPassword: string) => Promise<void>
  resetPasswordForEmail: (email: string) => Promise<void>
  clearPasswordRecovery: () => void
  clearAuthError: () => void
}

let initialized = false
let unsubscribeStore: (() => void) | null = null
let pushTimer: ReturnType<typeof setTimeout> | null = null

export const useAuthStore = create<AuthState>()((set) => ({
  session: null,
  syncStatus: 'offline',
  authError: null,
  passwordRecoveryActive: false,

  signInWithPassword: async (email, password) => {
    if (!supabase) throw new Error('Supabase yapılandırılmadı')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  },

  signUpWithPassword: async (email, password) => {
    if (!supabase) throw new Error('Supabase yapılandırılmadı')
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: new URL('/app', window.location.origin).toString(),
      },
    })
    if (error) throw error
  },

  signOut: async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  },

  deleteAccount: async () => {
    if (!supabase) throw new Error('Supabase yapılandırılmadı')
    const { error } = await supabase.rpc('delete_user')
    if (error) throw error
    await supabase.auth.signOut()
  },

  updatePassword: async (newPassword) => {
    if (!supabase) throw new Error('Supabase yapılandırılmadı')
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
    set({ passwordRecoveryActive: false })
  },

  resetPasswordForEmail: async (email) => {
    if (!supabase) throw new Error('Supabase yapılandırılmadı')
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: new URL('/app', window.location.origin).toString(),
    })
    if (error) throw error
  },

  clearPasswordRecovery: () => set({ passwordRecoveryActive: false }),

  clearAuthError: () => set({ authError: null }),
}))

function stopWatchingLocalStore() {
  unsubscribeStore?.()
  unsubscribeStore = null
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = null
}

function startWatchingLocalStore(userId: string) {
  stopWatchingLocalStore()
  if (!useUIStore.getState().autoSyncEnabled) return

  unsubscribeStore = useStore.subscribe(() => {
    if (!useUIStore.getState().autoSyncEnabled) return

    useAuthStore.setState({ syncStatus: 'syncing' })
    if (pushTimer) clearTimeout(pushTimer)
    pushTimer = setTimeout(() => {
      if (!useUIStore.getState().autoSyncEnabled) return

      pushToCloud(userId)
        .then(() => useAuthStore.setState({ syncStatus: 'synced' }))
        .catch(() => useAuthStore.setState({ syncStatus: 'error' }))
    }, 1500)
  })
}

async function handleSessionStart(userId: string) {
  if (!useUIStore.getState().autoSyncEnabled) {
    stopWatchingLocalStore()
    useAuthStore.setState({ syncStatus: 'offline' })
    return
  }

  useAuthStore.setState({ syncStatus: 'syncing' })
  try {
    await syncWithCloud(userId)
    useAuthStore.setState({ syncStatus: 'synced' })
  } catch {
    useAuthStore.setState({ syncStatus: 'error' })
  }
  startWatchingLocalStore(userId)
}

export function initAuth() {
  if (!isSupabaseConfigured || !supabase) return
  if (initialized) return
  initialized = true

  useUIStore.subscribe((state, previousState) => {
    if (state.autoSyncEnabled === previousState.autoSyncEnabled) return

    const session = useAuthStore.getState().session
    if (!state.autoSyncEnabled) {
      stopWatchingLocalStore()
      useAuthStore.setState({ syncStatus: 'offline' })
      return
    }

    if (session) void handleSessionStart(session.user.id)
  })

  supabase.auth.getSession().then(({ data }) => {
    useAuthStore.setState({ session: data.session })
    if (data.session) handleSessionStart(data.session.user.id)
  })

  supabase.auth.onAuthStateChange((event, session) => {
    useAuthStore.setState({ session })
    if (event === 'PASSWORD_RECOVERY') {
      useAuthStore.setState({ passwordRecoveryActive: true })
    }
    if (session) {
      handleSessionStart(session.user.id)
    } else {
      stopWatchingLocalStore()
      useAuthStore.setState({ syncStatus: 'offline' })
    }
  })

  // Çevrimdışıyken yapılan yerel değişiklikleri bağlantı geri gelince buluta
  // gönder / bulutta daha yeni bir sürüm varsa çek (syncWithCloud offline-first'tir).
  window.addEventListener('online', () => {
    const session = useAuthStore.getState().session
    if (session) handleSessionStart(session.user.id)
  })
}

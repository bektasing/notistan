import { create } from 'zustand'
import type { RealtimeChannel } from '@supabase/supabase-js'

import { supabase } from '@/lib/supabase'
import { translate } from '@/lib/i18n'
import { useUIStore } from '@/store/useUIStore'
import type {
  SharedFolderDocument,
  SharedFolderInvitation,
  SharedNote,
  SharedNoteRole,
  Todo,
  TodoStatus,
} from '@/types'
import {
  MAX_COLLABORATORS,
  type SharedNoteRow,
  appendSharedFolderDocument,
  cancelSharedFolderInvitation,
  createSharedNote,
  deleteSharedNote,
  inviteToSharedFolder,
  leaveSharedFolder,
  listMySharedFolderInvitations,
  listSharedFolderInvitations,
  listSharedNotes,
  mapSharedNoteRow,
  persistSharedFolderDocuments,
  removeSharedFolderDocument,
  renameSharedNote,
  respondToSharedFolderInvitation,
  setSharedNoteMembers,
} from '@/lib/shared-notes'

const DOCUMENT_DEBOUNCE_MS = 550

function t(key: string, vars?: Record<string, string | number>): string {
  return translate(useUIStore.getState().language, key, vars)
}

function errorMessage(error: unknown, fallbackKey: string): string {
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.trim()
  ) {
    return error.message
  }
  return t(fallbackKey)
}

interface SharedNotesState {
  notes: SharedNote[]
  loading: boolean
  error: string | null
  activeNoteId: string | null
  activeDocumentId: string | null
  activeContent: string
  activeTodos: Todo[]
  contentDirty: boolean
  todosDirty: boolean
  saving: boolean
  invitations: SharedFolderInvitation[]
  folderInvitations: SharedFolderInvitation[]
  invitationsLoading: boolean
  folderInvitationsLoading: boolean
  fetchNotes: () => Promise<void>
  fetchInvitations: () => Promise<void>
  fetchFolderInvitations: (folderId: string) => Promise<void>
  createNote: (ownerId: string, title: string) => Promise<string | null>
  createDocument: (folderId: string, title: string) => Promise<string | null>
  selectNote: (id: string | null) => void
  selectDocument: (folderId: string, documentId: string) => void
  updateActiveContent: (content: string) => void
  renameActiveNote: (title: string) => Promise<void>
  renameFolder: (folderId: string, title: string) => Promise<void>
  inviteCollaborator: (noteId: string, email: string) => Promise<void>
  respondToInvitation: (invitationId: string, accept: boolean) => Promise<boolean>
  cancelInvitation: (invitationId: string) => Promise<boolean>
  removeCollaborator: (noteId: string, email: string) => Promise<boolean>
  updateCollaboratorRole: (
    noteId: string,
    email: string,
    role: SharedNoteRole,
  ) => Promise<void>
  deleteNote: (id: string) => Promise<boolean>
  leaveNote: (id: string) => Promise<boolean>
  deleteDocument: (folderId: string, documentId: string) => Promise<boolean>
  clearError: () => void
  reset: () => void
  addTodo: (text: string) => void
  deleteTodo: (id: string) => void
  moveTodoStatus: (id: string, status: TodoStatus) => void
  reorderTodos: (status: TodoStatus, orderedIds: string[]) => void
  addSubtask: (todoId: string, text: string) => void
  toggleSubtask: (todoId: string, subtaskId: string) => void
  deleteSubtask: (todoId: string, subtaskId: string) => void
  updateTodoDetails: (todoId: string, details: string) => void
  setTodoCoverImage: (todoId: string, url: string | null) => void
}

let channel: RealtimeChannel | null = null
const documentPersistTimers = new Map<string, ReturnType<typeof setTimeout>>()
const folderMutationQueues = new Map<string, Promise<void>>()

function teardownChannel() {
  if (channel) {
    void channel.unsubscribe()
    channel = null
  }
}

function clearDocumentPersistTimers() {
  documentPersistTimers.forEach((timer) => clearTimeout(timer))
  documentPersistTimers.clear()
}

function clearFolderDocumentPersistTimers(folderId: string) {
  const prefix = `${folderId}:`
  documentPersistTimers.forEach((timer, key) => {
    if (!key.startsWith(prefix)) return
    clearTimeout(timer)
    documentPersistTimers.delete(key)
  })
}

function enqueueFolderMutation<T>(folderId: string, mutation: () => Promise<T>): Promise<T> {
  const previous = folderMutationQueues.get(folderId) ?? Promise.resolve()
  const current = previous.catch(() => undefined).then(mutation)
  const settled = current.then(
    () => undefined,
    () => undefined,
  )
  folderMutationQueues.set(folderId, settled)
  void settled.then(() => {
    if (folderMutationQueues.get(folderId) === settled) {
      folderMutationQueues.delete(folderId)
    }
  })
  return current
}

function hasPendingDocumentPersistence(folderId: string) {
  if (folderMutationQueues.has(folderId)) return true
  const prefix = `${folderId}:`
  return Array.from(documentPersistTimers.keys()).some((key) => key.startsWith(prefix))
}

function replaceDocument(
  documents: SharedFolderDocument[],
  documentId: string,
  updater: (document: SharedFolderDocument) => SharedFolderDocument,
) {
  return documents.map((document) =>
    document.id === documentId ? updater(document) : document,
  )
}

export const useSharedNotesStore = create<SharedNotesState>()((set, get) => {
  const scheduleDocumentPersist = (folderId: string, documentId: string) => {
    const timerKey = `${folderId}:${documentId}`
    const pendingTimer = documentPersistTimers.get(timerKey)
    if (pendingTimer) clearTimeout(pendingTimer)

    const timer = setTimeout(() => {
      documentPersistTimers.delete(timerKey)
      enqueueFolderMutation(folderId, async () => {
        const folder = get().notes.find((note) => note.id === folderId)
        if (!folder) return
        await persistSharedFolderDocuments(folderId, folder.documents)
      })
        .then(() => {
          if (
            get().activeNoteId === folderId &&
            get().activeDocumentId === documentId
          ) {
            set({
              contentDirty: false,
              todosDirty: false,
              saving: false,
            })
          }
        })
        .catch((err) => {
          const isActive =
            get().activeNoteId === folderId &&
            get().activeDocumentId === documentId
          set({
            contentDirty: isActive ? false : get().contentDirty,
            todosDirty: isActive ? false : get().todosDirty,
            saving: isActive ? false : get().saving,
            error: errorMessage(err, 'sharedNotes.errorSaveContentFailed'),
          })
        })
    }, DOCUMENT_DEBOUNCE_MS)
    documentPersistTimers.set(timerKey, timer)
  }

  const subscribeToFolder = (folderId: string) => {
    if (!supabase) return

    channel = supabase
      .channel(`shared_note_db:${folderId}`)
      .on<SharedNoteRow>(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shared_notes',
          filter: `id=eq.${folderId}`,
        },
        (payload) => {
          const updated = mapSharedNoteRow(payload.new)
          const localFolder = get().notes.find((note) => note.id === folderId)
          const effectiveUpdate =
            localFolder && hasPendingDocumentPersistence(folderId)
              ? { ...updated, documents: localFolder.documents }
              : updated
          set((state) => ({
            notes: state.notes.map((note) =>
              note.id === folderId ? effectiveUpdate : note,
            ),
          }))

          const state = get()
          if (state.activeNoteId !== folderId || !state.activeDocumentId) return
          const activeDocument = effectiveUpdate.documents.find(
            (document) => document.id === state.activeDocumentId,
          )

          if (!activeDocument) {
            set({
              activeDocumentId: null,
              activeContent: '',
              activeTodos: [],
              contentDirty: false,
              todosDirty: false,
              saving: false,
            })
            return
          }
          if (!state.contentDirty && activeDocument.content !== state.activeContent) {
            set({ activeContent: activeDocument.content })
          }
          if (
            !state.todosDirty &&
            JSON.stringify(activeDocument.todos) !== JSON.stringify(state.activeTodos)
          ) {
            set({ activeTodos: activeDocument.todos })
          }
        },
      )
      .on<SharedNoteRow>(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'shared_notes',
          filter: `id=eq.${folderId}`,
        },
        () => {
          set((state) => ({
            notes: state.notes.filter((note) => note.id !== folderId),
            activeNoteId: state.activeNoteId === folderId ? null : state.activeNoteId,
            activeDocumentId:
              state.activeNoteId === folderId ? null : state.activeDocumentId,
            activeContent: state.activeNoteId === folderId ? '' : state.activeContent,
            activeTodos: state.activeNoteId === folderId ? [] : state.activeTodos,
          }))
        },
      )
      .subscribe()
  }

  const mutateActiveTodos = (mapper: (todos: Todo[]) => Todo[]) => {
    const { activeNoteId, activeDocumentId } = get()
    if (!activeNoteId || !activeDocumentId) return
    set((state) => {
      const activeTodos = mapper(state.activeTodos)
      const updatedAt = new Date().toISOString()
      return {
        activeTodos,
        todosDirty: true,
        saving: true,
        notes: state.notes.map((folder) =>
          folder.id === activeNoteId
            ? {
                ...folder,
                updatedAt,
                documents: replaceDocument(
                  folder.documents,
                  activeDocumentId,
                  (document) => ({ ...document, todos: activeTodos, updatedAt }),
                ),
              }
            : folder,
        ),
      }
    })
    scheduleDocumentPersist(activeNoteId, activeDocumentId)
  }

  return {
    notes: [],
    loading: false,
    error: null,
    activeNoteId: null,
    activeDocumentId: null,
    activeContent: '',
    activeTodos: [],
    contentDirty: false,
    todosDirty: false,
    saving: false,
    invitations: [],
    folderInvitations: [],
    invitationsLoading: false,
    folderInvitationsLoading: false,

    fetchNotes: async () => {
      if (!supabase) return
      set({ loading: true, error: null })
      try {
        const notes = await listSharedNotes()
        set({ notes, loading: false })
      } catch (err) {
        set({
          loading: false,
          error: errorMessage(err, 'sharedNotes.errorLoadFailed'),
        })
      }
    },

    fetchInvitations: async () => {
      if (!supabase) return
      set({ invitationsLoading: true })
      try {
        const invitations = await listMySharedFolderInvitations()
        set({ invitations, invitationsLoading: false })
      } catch (err) {
        set({
          invitationsLoading: false,
          error: errorMessage(err, 'sharedNotes.errorLoadInvitationsFailed'),
        })
      }
    },

    fetchFolderInvitations: async (folderId) => {
      if (!supabase) return
      set({ folderInvitationsLoading: true })
      try {
        const folderInvitations = await listSharedFolderInvitations(folderId)
        set({ folderInvitations, folderInvitationsLoading: false })
      } catch (err) {
        set({
          folderInvitationsLoading: false,
          error: errorMessage(err, 'sharedNotes.errorLoadInvitationsFailed'),
        })
      }
    },

    selectNote: (id) => {
      teardownChannel()
      if (!id || !supabase) {
        set({
          activeNoteId: null,
          activeDocumentId: null,
          activeContent: '',
          activeTodos: [],
          contentDirty: false,
          todosDirty: false,
          saving: false,
        })
        return
      }
      set({
        activeNoteId: id,
        activeDocumentId: null,
        activeContent: '',
        activeTodos: [],
        contentDirty: false,
        todosDirty: false,
        saving: false,
      })
      subscribeToFolder(id)
    },

    selectDocument: (folderId, documentId) => {
      teardownChannel()
      if (!supabase) return
      const folder = get().notes.find((note) => note.id === folderId)
      const document = folder?.documents.find((item) => item.id === documentId)
      if (!folder || !document) return

      set({
        activeNoteId: folderId,
        activeDocumentId: documentId,
        activeContent: document.content,
        activeTodos: document.todos,
        contentDirty: false,
        todosDirty: false,
        saving: false,
      })
      subscribeToFolder(folderId)
    },

    updateActiveContent: (content) => {
      const { activeNoteId, activeDocumentId } = get()
      if (!activeNoteId || !activeDocumentId) return
      const updatedAt = new Date().toISOString()
      set((state) => ({
        activeContent: content,
        contentDirty: true,
        saving: true,
        notes: state.notes.map((folder) =>
          folder.id === activeNoteId
            ? {
                ...folder,
                updatedAt,
                documents: replaceDocument(
                  folder.documents,
                  activeDocumentId,
                  (document) => ({ ...document, content, updatedAt }),
                ),
              }
            : folder,
        ),
      }))
      scheduleDocumentPersist(activeNoteId, activeDocumentId)
    },

    renameActiveNote: async (title) => {
      const { activeNoteId, activeDocumentId } = get()
      if (!activeNoteId || !activeDocumentId) return
      const folder = get().notes.find((note) => note.id === activeNoteId)
      if (!folder) return

      const trimmed = title.trim() || t('sidebar.untitledNote')
      const updatedAt = new Date().toISOString()
      const documents = replaceDocument(
        folder.documents,
        activeDocumentId,
        (document) => ({ ...document, title: trimmed, updatedAt }),
      )
      set((state) => ({
        notes: state.notes.map((note) =>
          note.id === activeNoteId ? { ...note, documents, updatedAt } : note,
        ),
      }))
      try {
        await enqueueFolderMutation(activeNoteId, async () => {
          const currentFolder = get().notes.find((note) => note.id === activeNoteId)
          if (currentFolder) {
            await persistSharedFolderDocuments(activeNoteId, currentFolder.documents)
          }
        })
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorRenameFailed') })
      }
    },

    renameFolder: async (folderId, title) => {
      const trimmed = title.trim() || t('sidebar.untitledSharedNote')
      set((state) => ({
        notes: state.notes.map((note) =>
          note.id === folderId ? { ...note, title: trimmed } : note,
        ),
      }))
      try {
        await renameSharedNote(folderId, trimmed)
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorRenameFailed') })
      }
    },

    createNote: async (ownerId, title) => {
      try {
        const note = await createSharedNote(ownerId, title)
        set((state) => ({ notes: [note, ...state.notes] }))
        get().selectNote(note.id)
        return note.id
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorCreateFailed') })
        return null
      }
    },

    createDocument: async (folderId, title) => {
      const folder = get().notes.find((note) => note.id === folderId)
      if (!folder) return null

      const now = new Date().toISOString()
      const document: SharedFolderDocument = {
        id: crypto.randomUUID(),
        title: title.trim() || t('sidebar.untitledNote'),
        content: '',
        todos: [],
        createdAt: now,
        updatedAt: now,
      }
      const documents = [...folder.documents, document]
      set((state) => ({
        error: null,
        notes: state.notes.map((note) =>
          note.id === folderId ? { ...note, documents, updatedAt: now } : note,
        ),
      }))
      get().selectDocument(folderId, document.id)

      try {
        await enqueueFolderMutation(folderId, () =>
          appendSharedFolderDocument(folderId, document),
        )
        return document.id
      } catch (err) {
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === folderId
              ? {
                  ...note,
                  documents: note.documents.filter((item) => item.id !== document.id),
                }
              : note,
          ),
          error: errorMessage(err, 'sharedNotes.errorCreateFailed'),
        }))
        if (
          get().activeNoteId === folderId &&
          get().activeDocumentId === document.id
        ) {
          get().selectNote(folderId)
        }
        return null
      }
    },

    inviteCollaborator: async (noteId, email) => {
      const note = get().notes.find((item) => item.id === noteId)
      if (!note) return
      const trimmed = email.trim().toLowerCase()
      if (!trimmed || note.collaborators.includes(trimmed)) return
      const pendingCount = get().folderInvitations.filter(
        (invitation) => invitation.folderId === noteId,
      ).length
      if (note.collaborators.length + pendingCount >= MAX_COLLABORATORS) {
        set({ error: t('sharedNotes.errorMaxCollaborators', { max: MAX_COLLABORATORS }) })
        return
      }
      try {
        const invitation = await inviteToSharedFolder(noteId, trimmed)
        set((state) => ({
          folderInvitations: [
            invitation,
            ...state.folderInvitations.filter(
              (item) => item.id !== invitation.id,
            ),
          ],
        }))
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorInviteFailed') })
      }
    },

    respondToInvitation: async (invitationId, accept) => {
      try {
        await respondToSharedFolderInvitation(invitationId, accept)
        set((state) => ({
          invitations: state.invitations.filter(
            (invitation) => invitation.id !== invitationId,
          ),
        }))
        if (accept) await get().fetchNotes()
        return true
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorRespondInvitationFailed') })
        return false
      }
    },

    cancelInvitation: async (invitationId) => {
      try {
        await cancelSharedFolderInvitation(invitationId)
        set((state) => ({
          folderInvitations: state.folderInvitations.filter(
            (invitation) => invitation.id !== invitationId,
          ),
        }))
        return true
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorCancelInvitationFailed') })
        return false
      }
    },

    removeCollaborator: async (noteId, email) => {
      const note = get().notes.find((item) => item.id === noteId)
      if (!note) return false
      const next = note.collaborators.filter((collaborator) => collaborator !== email)
      const nextRoles = { ...note.memberRoles }
      delete nextRoles[email]
      try {
        await setSharedNoteMembers(noteId, next, nextRoles)
        set((state) => ({
          notes: state.notes.map((item) =>
            item.id === noteId
              ? { ...item, collaborators: next, memberRoles: nextRoles }
              : item,
          ),
        }))
        return true
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorRemoveFailed') })
        return false
      }
    },

    updateCollaboratorRole: async (noteId, email, role) => {
      const note = get().notes.find((item) => item.id === noteId)
      if (!note || !note.collaborators.includes(email)) return
      const nextRoles = { ...note.memberRoles, [email]: role }
      try {
        await setSharedNoteMembers(noteId, note.collaborators, nextRoles)
        set((state) => ({
          notes: state.notes.map((item) =>
            item.id === noteId ? { ...item, memberRoles: nextRoles } : item,
          ),
        }))
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorRoleFailed') })
      }
    },

    deleteNote: async (id) => {
      try {
        await enqueueFolderMutation(id, () => deleteSharedNote(id))
        if (get().activeNoteId === id) teardownChannel()
        set((state) => ({
          notes: state.notes.filter((note) => note.id !== id),
          activeNoteId: state.activeNoteId === id ? null : state.activeNoteId,
          activeDocumentId: state.activeNoteId === id ? null : state.activeDocumentId,
          activeContent: state.activeNoteId === id ? '' : state.activeContent,
          activeTodos: state.activeNoteId === id ? [] : state.activeTodos,
        }))
        return true
      } catch (err) {
        set({ error: errorMessage(err, 'sharedNotes.errorDeleteFailed') })
        return false
      }
    },

    leaveNote: async (id) => {
      const folder = get().notes.find((note) => note.id === id)
      const timerPrefix = `${id}:`
      const scheduledDocumentIds = Array.from(documentPersistTimers.keys())
        .filter((key) => key.startsWith(timerPrefix))
        .map((key) => key.slice(timerPrefix.length))
      clearFolderDocumentPersistTimers(id)

      try {
        await enqueueFolderMutation(id, async () => {
          if (folder && scheduledDocumentIds.length > 0) {
            await persistSharedFolderDocuments(id, folder.documents)
          }
          await leaveSharedFolder(id)
        })
        if (get().activeNoteId === id) teardownChannel()
        set((state) => ({
          notes: state.notes.filter((note) => note.id !== id),
          activeNoteId: state.activeNoteId === id ? null : state.activeNoteId,
          activeDocumentId: state.activeNoteId === id ? null : state.activeDocumentId,
          activeContent: state.activeNoteId === id ? '' : state.activeContent,
          activeTodos: state.activeNoteId === id ? [] : state.activeTodos,
          contentDirty: state.activeNoteId === id ? false : state.contentDirty,
          todosDirty: state.activeNoteId === id ? false : state.todosDirty,
          saving: state.activeNoteId === id ? false : state.saving,
        }))
        return true
      } catch (err) {
        scheduledDocumentIds.forEach((documentId) => {
          scheduleDocumentPersist(id, documentId)
        })
        set({ error: errorMessage(err, 'sharedNotes.errorLeaveFailed') })
        return false
      }
    },

    deleteDocument: async (folderId, documentId) => {
      const folder = get().notes.find((note) => note.id === folderId)
      if (!folder) return false
      const removedIndex = folder.documents.findIndex(
        (document) => document.id === documentId,
      )
      const removedDocument = folder.documents[removedIndex]
      if (!removedDocument) return false
      const documents = folder.documents.filter((document) => document.id !== documentId)
      const wasActive =
        get().activeNoteId === folderId && get().activeDocumentId === documentId
      set((state) => ({
        error: null,
        notes: state.notes.map((note) =>
          note.id === folderId ? { ...note, documents } : note,
        ),
      }))
      if (wasActive) get().selectNote(folderId)

      try {
        await enqueueFolderMutation(folderId, () =>
          removeSharedFolderDocument(folderId, documentId),
        )
        return true
      } catch (err) {
        set((state) => ({
          notes: state.notes.map((note) => {
            if (
              note.id !== folderId ||
              note.documents.some((document) => document.id === documentId)
            ) {
              return note
            }
            const restoredDocuments = [...note.documents]
            restoredDocuments.splice(
              Math.min(removedIndex, restoredDocuments.length),
              0,
              removedDocument,
            )
            return { ...note, documents: restoredDocuments }
          }),
          error: errorMessage(err, 'sharedNotes.errorDeleteFailed'),
        }))
        if (wasActive) get().selectDocument(folderId, documentId)
        return false
      }
    },

    reset: () => {
      teardownChannel()
      clearDocumentPersistTimers()
      folderMutationQueues.clear()
      set({
        notes: [],
        loading: false,
        error: null,
        activeNoteId: null,
        activeDocumentId: null,
        activeContent: '',
        activeTodos: [],
        contentDirty: false,
        todosDirty: false,
        saving: false,
        invitations: [],
        folderInvitations: [],
        invitationsLoading: false,
        folderInvitationsLoading: false,
      })
    },

    clearError: () => set({ error: null }),

    addTodo: (text) => {
      const { activeDocumentId } = get()
      mutateActiveTodos((todos) => [
        ...todos,
        {
          id: crypto.randomUUID(),
          groupId: activeDocumentId ?? '',
          text,
          isCompleted: false,
          createdAt: Date.now(),
          status: 'todo',
          subtasks: [],
          details: '',
          startedAt: null,
        },
      ])
    },

    deleteTodo: (id) => {
      mutateActiveTodos((todos) => todos.filter((todo) => todo.id !== id))
    },

    moveTodoStatus: (id, status) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) => {
          if (todo.id !== id || todo.status === status) return todo
          return {
            ...todo,
            status,
            isCompleted: status === 'done',
            startedAt: status === 'in-progress' ? Date.now() : null,
          }
        }),
      )
    },

    reorderTodos: (status, orderedIds) => {
      mutateActiveTodos((todos) => {
        const position = new Map(orderedIds.map((id, index) => [id, index]))
        const rest = todos.filter((todo) => todo.status !== status)
        const column = todos
          .filter((todo) => todo.status === status)
          .sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0))
        return [...rest, ...column]
      })
    },

    addSubtask: (todoId, text) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) =>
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
      )
    },

    toggleSubtask: (todoId, subtaskId) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) =>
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
      )
    },

    deleteSubtask: (todoId, subtaskId) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) =>
          todo.id === todoId
            ? { ...todo, subtasks: todo.subtasks.filter((subtask) => subtask.id !== subtaskId) }
            : todo,
        ),
      )
    },

    updateTodoDetails: (todoId, details) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) => (todo.id === todoId ? { ...todo, details } : todo)),
      )
    },

    setTodoCoverImage: (todoId, url) => {
      mutateActiveTodos((todos) =>
        todos.map((todo) =>
          todo.id === todoId ? { ...todo, coverImage: url ?? undefined } : todo,
        ),
      )
    },
  }
})

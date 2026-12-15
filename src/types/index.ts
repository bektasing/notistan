export interface Group {
  id: string;
  name: string;
  icon?: string;
  color?: string;
  isPinned?: boolean;
  createdAt: number;
  updatedAt?: number;
}

export interface Note {
  id: string;
  groupId: string | null;
  title: string;
  content: string;
  updatedAt: number;
  tags?: string[];
  isPinned?: boolean;
  archivedAt?: number | null;
  deletedAt?: number | null;
}

export type TodoStatus = 'todo' | 'in-progress' | 'done';

export interface Subtask {
  id: string;
  text: string;
  isCompleted: boolean;
}

export interface Todo {
  id: string;
  groupId: string;
  text: string;
  isCompleted: boolean;
  createdAt: number;
  updatedAt?: number;
  tags?: string[];
  status: TodoStatus;
  subtasks: Subtask[];
  details: string;
  startedAt: number | null;
  coverImage?: string;
}

export type SharedNoteRole = 'manager' | 'member';

export interface SharedFolderDocument {
  id: string;
  title: string;
  content: string;
  todos: Todo[];
  createdAt: string;
  updatedAt: string;
}

export interface SharedNote {
  id: string;
  title: string;
  ownerId: string;
  collaborators: string[];
  memberRoles: Record<string, SharedNoteRole>;
  documents: SharedFolderDocument[];
  createdAt: string;
  updatedAt: string;
}

export interface SharedFolderInvitation {
  id: string;
  folderId: string;
  folderTitle: string;
  invitedEmail: string;
  inviterEmail: string;
  createdAt: string;
}

export interface TodoActions {
  addTodo: (text: string) => void;
  deleteTodo: (id: string) => void;
  moveTodoStatus: (id: string, status: TodoStatus) => void;
  reorderTodos: (status: TodoStatus, orderedIds: string[]) => void;
  addSubtask: (todoId: string, text: string) => void;
  toggleSubtask: (todoId: string, subtaskId: string) => void;
  deleteSubtask: (todoId: string, subtaskId: string) => void;
  updateTodoDetails: (todoId: string, details: string) => void;
  setTodoCoverImage: (todoId: string, url: string | null) => void;
}

export interface AppState {
  groups: Group[];
  notes: Note[];
  todos: Todo[];
  activeGroupId: string | null;
  activeItemId: string | null;

  // CRUD Aksiyonları
  addGroup: (name: string, icon?: string, color?: string) => string;
  renameGroup: (id: string, name: string) => void;
  updateGroupAppearance: (
    id: string,
    appearance: { icon?: string | null; color?: string | null },
  ) => void;
  reorderGroups: (orderedIds: string[]) => void;
  togglePinGroup: (id: string) => void;
  deleteGroup: (id: string) => void;
  addNote: (groupId: string | null, title: string) => string;
  updateNote: (id: string, content: string, title?: string) => void;
  moveNote: (id: string, targetGroupId: string | null) => void;
  togglePinNote: (id: string) => void;
  archiveNote: (id: string) => void;
  unarchiveNote: (id: string) => void;
  deleteNote: (id: string) => void;
  restoreNote: (id: string) => void;
  permanentlyDeleteNote: (id: string) => void;
  emptyTrash: () => void;
  purgeExpiredTrash: (maxAgeMs?: number) => void;
  addNoteTag: (id: string, tag: string) => void;
  removeNoteTag: (id: string, tag: string) => void;
  addTodo: (groupId: string, text: string) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  reorderTodos: (groupId: string, status: TodoStatus, orderedIds: string[]) => void;
  moveTodoStatus: (id: string, status: TodoStatus) => void;
  addSubtask: (todoId: string, text: string) => void;
  toggleSubtask: (todoId: string, subtaskId: string) => void;
  deleteSubtask: (todoId: string, subtaskId: string) => void;
  updateTodoDetails: (todoId: string, details: string) => void;
  setTodoCoverImage: (todoId: string, url: string | null) => void;
  addTodoTag: (id: string, tag: string) => void;
  removeTodoTag: (id: string, tag: string) => void;
  setActiveGroup: (groupId: string | null) => void;
  setActiveItem: (itemId: string | null) => void;
}

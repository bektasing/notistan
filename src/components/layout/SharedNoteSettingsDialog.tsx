import { useEffect, useMemo, useState } from 'react'
import {
  Clock3,
  Crown,
  FolderLock,
  LoaderCircle,
  LogOut,
  MailPlus,
  Trash2,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'

import type { SharedNoteRole } from '@/types'
import { MAX_COLLABORATORS } from '@/lib/shared-notes'
import { useTranslation } from '@/hooks/use-translation'
import { useAuthStore } from '@/store/useAuthStore'
import { useSharedNotesStore } from '@/store/useSharedNotesStore'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ConfirmDialog } from '@/components/layout/ConfirmDialog'

interface SharedNoteSettingsDialogProps {
  noteId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const ROLES: SharedNoteRole[] = ['member', 'manager']

export function SharedNoteSettingsDialog({
  noteId,
  open,
  onOpenChange,
}: SharedNoteSettingsDialogProps) {
  const { t } = useTranslation()
  const session = useAuthStore((state) => state.session)
  const note = useSharedNotesStore((state) =>
    state.notes.find((item) => item.id === noteId),
  )
  const error = useSharedNotesStore((state) => state.error)
  const folderInvitations = useSharedNotesStore(
    (state) => state.folderInvitations,
  )
  const folderInvitationsLoading = useSharedNotesStore(
    (state) => state.folderInvitationsLoading,
  )
  const fetchFolderInvitations = useSharedNotesStore(
    (state) => state.fetchFolderInvitations,
  )
  const inviteCollaborator = useSharedNotesStore((state) => state.inviteCollaborator)
  const cancelInvitation = useSharedNotesStore((state) => state.cancelInvitation)
  const removeCollaborator = useSharedNotesStore((state) => state.removeCollaborator)
  const updateCollaboratorRole = useSharedNotesStore(
    (state) => state.updateCollaboratorRole,
  )
  const renameFolder = useSharedNotesStore((state) => state.renameFolder)
  const deleteNote = useSharedNotesStore((state) => state.deleteNote)
  const leaveNote = useSharedNotesStore((state) => state.leaveNote)
  const clearError = useSharedNotesStore((state) => state.clearError)

  const [email, setEmail] = useState('')
  const [folderName, setFolderName] = useState('')
  const [busyMember, setBusyMember] = useState<string | null>(null)
  const [busyInvitation, setBusyInvitation] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState<string | null>(null)

  const currentEmail = session?.user.email?.toLowerCase() ?? ''
  const isOwner = Boolean(note && session && note.ownerId === session.user.id)
  const currentRole: SharedNoteRole = isOwner
    ? 'manager'
    : note?.memberRoles[currentEmail] ?? 'member'
  const canManage = isOwner || currentRole === 'manager'
  const memberCount = (note?.collaborators.length ?? 0) + 1
  const pendingInvitations = folderInvitations.filter(
    (invitation) => invitation.folderId === note?.id,
  )
  const occupiedMemberSlots =
    (note?.collaborators.length ?? 0) + pendingInvitations.length

  const ownerLabel = useMemo(() => {
    if (isOwner && session?.user.email) return session.user.email
    return t('sharedSettings.ownerLabel')
  }, [isOwner, session?.user.email, t])

  useEffect(() => {
    if (open) {
      setFolderName(note?.title ?? '')
      if (note?.id) void fetchFolderInvitations(note.id)
    } else {
      setEmail('')
      setFolderName('')
      setBusyMember(null)
      setBusyInvitation(null)
      setInviting(false)
      setLeaveConfirmOpen(false)
      setMemberToRemove(null)
      clearError()
    }
  }, [clearError, fetchFolderInvitations, note?.id, note?.title, open])

  if (!note) return null

  const handleInvite = async () => {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !canManage) return
    clearError()
    setInviting(true)
    try {
      await inviteCollaborator(note.id, trimmed)
      if (!useSharedNotesStore.getState().error) setEmail('')
    } finally {
      setInviting(false)
    }
  }

  const handleCancelInvitation = async (invitationId: string) => {
    if (!canManage) return
    clearError()
    setBusyInvitation(invitationId)
    try {
      await cancelInvitation(invitationId)
    } finally {
      setBusyInvitation(null)
    }
  }

  const handleRenameFolder = async () => {
    const trimmed = folderName.trim()
    if (!trimmed || !canManage || trimmed === note.title) return
    clearError()
    await renameFolder(note.id, trimmed)
  }

  const handleRoleChange = async (memberEmail: string, role: SharedNoteRole) => {
    if (!canManage) return
    clearError()
    setBusyMember(memberEmail)
    try {
      await updateCollaboratorRole(note.id, memberEmail, role)
    } finally {
      setBusyMember(null)
    }
  }

  const handleRemove = async (memberEmail: string) => {
    if (!canManage) return false
    clearError()
    setBusyMember(memberEmail)
    try {
      return await removeCollaborator(note.id, memberEmail)
    } finally {
      setBusyMember(null)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[min(90dvh,52rem)] min-w-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="shrink-0 px-4 pt-4 pr-14 pb-3 sm:px-6 sm:pt-6 sm:pr-16">
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                <FolderLock className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="truncate text-lg">{note.title}</DialogTitle>
                <DialogDescription className="mt-1">
                  {t('sharedSettings.description')}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 pb-4 sm:px-6">
            <Badge variant="secondary" className="gap-1.5">
              <UsersRound />
              {t('sharedSettings.memberCount', { count: memberCount })}
            </Badge>
            {pendingInvitations.length > 0 && (
              <Badge variant="outline" className="gap-1.5">
                <Clock3 />
                {t('sharedSettings.pendingCount', {
                  count: pendingInvitations.length,
                })}
              </Badge>
            )}
            <Badge variant="outline">
              {t(`sharedSettings.role.${currentRole}`)}
            </Badge>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
          <section className="flex flex-col gap-2 rounded-2xl border bg-muted/30 p-4">
            <div>
              <h3 className="text-sm font-semibold">{t('sharedSettings.folderName')}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t('sharedSettings.folderNameDescription')}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={folderName}
                onChange={(event) => setFolderName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void handleRenameFolder()
                  }
                }}
                disabled={!canManage}
                aria-label={t('sharedSettings.folderName')}
              />
              {canManage && (
                <Button
                  variant="outline"
                  disabled={!folderName.trim() || folderName.trim() === note.title}
                  onClick={() => void handleRenameFolder()}
                >
                  {t('common.save')}
                </Button>
              )}
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border bg-muted/30 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">{t('sharedSettings.inviteBox')}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {canManage
                    ? t('sharedSettings.inviteDescription')
                    : t('sharedSettings.memberOnlyDescription')}
                </p>
              </div>
              <MailPlus className="size-4 shrink-0 text-muted-foreground" />
            </div>

            {canManage && occupiedMemberSlots < MAX_COLLABORATORS && (
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void handleInvite()
                    }
                  }}
                  placeholder={t('sharedSettings.emailPlaceholder')}
                  aria-label={t('sharedSettings.emailLabel')}
                  className="min-w-0 flex-1"
                />
                <Button
                  className="w-full shrink-0 sm:w-auto"
                  disabled={!email.trim() || inviting}
                  onClick={() => void handleInvite()}
                >
                  {inviting ? (
                    <LoaderCircle data-icon="inline-start" className="animate-spin" />
                  ) : (
                    <MailPlus data-icon="inline-start" />
                  )}
                  {t('sharedSettings.invite')}
                </Button>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t('sharedSettings.defaultMemberDescription')}
                </p>
              </div>
            )}

            {canManage && occupiedMemberSlots >= MAX_COLLABORATORS && (
              <p className="text-xs text-muted-foreground">
                {t('sharedSettings.memberLimit', { max: MAX_COLLABORATORS + 1 })}
              </p>
            )}

            {canManage && folderInvitationsLoading && (
              <div className="flex min-h-12 items-center justify-center text-muted-foreground">
                <LoaderCircle className="animate-spin" />
              </div>
            )}

            {canManage && pendingInvitations.length > 0 && (
              <div className="flex min-w-0 flex-col gap-2 border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  {t('sharedSettings.pendingInvitations')}
                </p>
                {pendingInvitations.map((invitation) => (
                  <div
                    key={invitation.id}
                    className="flex min-w-0 flex-col gap-2 rounded-xl border bg-background p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                        <Clock3 className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="break-all text-sm font-medium">
                          {invitation.invitedEmail}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t('sharedSettings.awaitingAcceptance')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <Badge variant="outline">
                        {t('sharedSettings.pending')}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={busyInvitation === invitation.id}
                        aria-label={t('sharedSettings.cancelInvitation', {
                          email: invitation.invitedEmail,
                        })}
                        onClick={() => void handleCancelInvitation(invitation.id)}
                      >
                        {busyInvitation === invitation.id ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <X />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold">{t('sharedSettings.members')}</h3>
              <span className="text-xs text-muted-foreground">
                {memberCount}/{MAX_COLLABORATORS + 1}
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex min-w-0 flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                    <Crown className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-all text-sm font-medium">{ownerLabel}</p>
                    <p className="text-xs text-muted-foreground">
                      {t('sharedSettings.owner')}
                    </p>
                  </div>
                </div>
                <Badge className="w-fit">{t('sharedSettings.role.manager')}</Badge>
              </div>

              {note.collaborators.map((memberEmail) => {
                const role = note.memberRoles[memberEmail] ?? 'member'
                const busy = busyMember === memberEmail
                const isCurrentUser = memberEmail === currentEmail

                return (
                  <div
                    key={memberEmail}
                    className="flex min-h-14 flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                        <UserRound className="size-4" />
                      </div>
                      <p className="min-w-0 break-all text-sm font-medium">
                        {memberEmail}
                      </p>
                    </div>

                    {canManage ? (
                      <div className="flex min-w-0 items-center gap-2 sm:shrink-0">
                        <Select
                          value={role}
                          onValueChange={(value) => {
                            if (value) {
                              void handleRoleChange(memberEmail, value as SharedNoteRole)
                            }
                          }}
                          disabled={busy || isCurrentUser}
                        >
                          <SelectTrigger
                            size="sm"
                            className="min-w-0 flex-1 sm:w-32 sm:flex-none"
                            aria-label={t('sharedSettings.roleLabel')}
                          >
                            <SelectValue>
                              {() => t(`sharedSettings.role.${role}`)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {ROLES.map((memberRole) => (
                                <SelectItem key={memberRole} value={memberRole}>
                                  {t(`sharedSettings.role.${memberRole}`)}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={busy || isCurrentUser}
                          aria-label={t('sharedSettings.removeMember', {
                            email: memberEmail,
                          })}
                          onClick={() => {
                            clearError()
                            setMemberToRemove(memberEmail)
                          }}
                        >
                          {busy ? <LoaderCircle className="animate-spin" /> : <X />}
                        </Button>
                      </div>
                    ) : (
                      <Badge variant="outline">
                        {t(`sharedSettings.role.${role}`)}
                      </Badge>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {isOwner && (
            <>
              <Separator />
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">{t('sharedSettings.deleteFolder')}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('sharedSettings.deleteFolderDescription')}
                  </p>
                </div>
                <Button variant="destructive" onClick={() => setDeleteConfirmOpen(true)}>
                  <Trash2 data-icon="inline-start" />
                  {t('common.delete')}
                </Button>
              </div>
            </>
          )}
          {!isOwner && (
            <>
              <Separator />
              <div className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">
                    {t('sharedSettings.leaveFolder')}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {t('sharedSettings.leaveFolderDescription')}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
                  onClick={() => {
                    clearError()
                    setLeaveConfirmOpen(true)
                  }}
                >
                  <LogOut data-icon="inline-start" />
                  {t('sharedSettings.leaveAction')}
                </Button>
              </div>
            </>
          )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={memberToRemove !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setMemberToRemove(null)
        }}
        title={t('sharedSettings.removeMemberConfirmTitle')}
        description={t('sharedSettings.removeMemberConfirmDescription', {
          email: memberToRemove ?? '',
          folder: note.title,
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('sharedSettings.removeMemberAction')}
        destructive
        error={error}
        onConfirm={async () => {
          if (!memberToRemove) return false
          const removed = await handleRemove(memberToRemove)
          if (removed) setMemberToRemove(null)
          return removed
        }}
      />

      <ConfirmDialog
        open={leaveConfirmOpen}
        onOpenChange={setLeaveConfirmOpen}
        title={t('sharedSettings.leaveConfirmTitle')}
        description={t('sharedSettings.leaveConfirmDescription', {
          folder: note.title,
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('sharedSettings.leaveAction')}
        destructive
        error={error}
        onConfirm={async () => {
          clearError()
          const left = await leaveNote(note.id)
          if (left) onOpenChange(false)
          return left
        }}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={t('sharedSettings.deleteConfirmTitle')}
        description={t('sharedSettings.deleteConfirmDescription')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('common.delete')}
        destructive
        error={error}
        onConfirm={async () => {
          clearError()
          const deleted = await deleteNote(note.id)
          if (deleted) onOpenChange(false)
          return deleted
        }}
      />
    </>
  )
}

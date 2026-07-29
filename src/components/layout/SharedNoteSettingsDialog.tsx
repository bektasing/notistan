import { useEffect, useMemo, useState } from 'react'
import {
  Crown,
  FolderLock,
  LoaderCircle,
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
  const inviteCollaborator = useSharedNotesStore((state) => state.inviteCollaborator)
  const removeCollaborator = useSharedNotesStore((state) => state.removeCollaborator)
  const updateCollaboratorRole = useSharedNotesStore(
    (state) => state.updateCollaboratorRole,
  )
  const renameFolder = useSharedNotesStore((state) => state.renameFolder)
  const deleteNote = useSharedNotesStore((state) => state.deleteNote)
  const clearError = useSharedNotesStore((state) => state.clearError)

  const [email, setEmail] = useState('')
  const [folderName, setFolderName] = useState('')
  const [inviteRole, setInviteRole] = useState<SharedNoteRole>('member')
  const [busyMember, setBusyMember] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  const currentEmail = session?.user.email?.toLowerCase() ?? ''
  const isOwner = Boolean(note && session && note.ownerId === session.user.id)
  const currentRole: SharedNoteRole = isOwner
    ? 'manager'
    : note?.memberRoles[currentEmail] ?? 'member'
  const canManage = isOwner || currentRole === 'manager'
  const memberCount = (note?.collaborators.length ?? 0) + 1

  const ownerLabel = useMemo(() => {
    if (isOwner && session?.user.email) return session.user.email
    return t('sharedSettings.ownerLabel')
  }, [isOwner, session?.user.email, t])

  useEffect(() => {
    if (open) {
      setFolderName(note?.title ?? '')
    } else {
      setEmail('')
      setFolderName('')
      setInviteRole('member')
      setBusyMember(null)
      setInviting(false)
      clearError()
    }
  }, [clearError, note?.title, open])

  if (!note) return null

  const handleInvite = async () => {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !canManage) return
    clearError()
    setInviting(true)
    try {
      await inviteCollaborator(note.id, trimmed, inviteRole)
      if (!useSharedNotesStore.getState().error) setEmail('')
    } finally {
      setInviting(false)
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
    if (!canManage) return
    clearError()
    setBusyMember(memberEmail)
    try {
      await removeCollaborator(note.id, memberEmail)
    } finally {
      setBusyMember(null)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl gap-5">
          <DialogHeader className="pr-10">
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

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1.5">
              <UsersRound />
              {t('sharedSettings.memberCount', { count: memberCount })}
            </Badge>
            <Badge variant="outline">
              {t(`sharedSettings.role.${currentRole}`)}
            </Badge>
          </div>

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

            {canManage && note.collaborators.length < MAX_COLLABORATORS && (
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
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
                />
                <Select
                  value={inviteRole}
                  onValueChange={(value) => {
                    if (value) setInviteRole(value as SharedNoteRole)
                  }}
                >
                  <SelectTrigger className="w-full" aria-label={t('sharedSettings.roleLabel')}>
                    <SelectValue>
                      {() => t(`sharedSettings.role.${inviteRole}`)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {t(`sharedSettings.role.${role}`)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <Button disabled={!email.trim() || inviting} onClick={() => void handleInvite()}>
                  {inviting ? (
                    <LoaderCircle data-icon="inline-start" className="animate-spin" />
                  ) : (
                    <MailPlus data-icon="inline-start" />
                  )}
                  {t('sharedSettings.invite')}
                </Button>
              </div>
            )}

            {canManage && note.collaborators.length >= MAX_COLLABORATORS && (
              <p className="text-xs text-muted-foreground">
                {t('sharedSettings.memberLimit', { max: MAX_COLLABORATORS + 1 })}
              </p>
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

            <div className="flex max-h-72 flex-col gap-2 overflow-y-auto overscroll-contain">
              <div className="flex min-h-14 items-center gap-3 rounded-xl border p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                  <Crown className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{ownerLabel}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('sharedSettings.owner')}
                  </p>
                </div>
                <Badge>{t('sharedSettings.role.manager')}</Badge>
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
                      <p className="truncate text-sm font-medium">{memberEmail}</p>
                    </div>

                    {canManage ? (
                      <div className="flex items-center gap-2">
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
                            className="min-w-32 flex-1 sm:flex-none"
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
                          onClick={() => void handleRemove(memberEmail)}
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
        </DialogContent>
      </Dialog>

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

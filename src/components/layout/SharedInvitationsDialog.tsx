import { useState } from 'react'
import { Check, FolderLock, LoaderCircle, MailOpen, X } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'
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

interface SharedInvitationsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SharedInvitationsDialog({
  open,
  onOpenChange,
}: SharedInvitationsDialogProps) {
  const { t } = useTranslation()
  const invitations = useSharedNotesStore((state) => state.invitations)
  const loading = useSharedNotesStore((state) => state.invitationsLoading)
  const error = useSharedNotesStore((state) => state.error)
  const respondToInvitation = useSharedNotesStore(
    (state) => state.respondToInvitation,
  )
  const clearError = useSharedNotesStore((state) => state.clearError)
  const [busyInvitation, setBusyInvitation] = useState<string | null>(null)

  const handleResponse = async (invitationId: string, accept: boolean) => {
    clearError()
    setBusyInvitation(invitationId)
    try {
      const completed = await respondToInvitation(invitationId, accept)
      if (
        completed &&
        useSharedNotesStore.getState().invitations.length === 0
      ) {
        onOpenChange(false)
      }
    } finally {
      setBusyInvitation(null)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) {
          setBusyInvitation(null)
          clearError()
        }
      }}
    >
      <DialogContent className="flex max-h-[min(90dvh,42rem)] min-w-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b px-4 pt-4 pr-14 pb-4 sm:px-6 sm:pt-6 sm:pr-16">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
              <MailOpen className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle>{t('invitations.title')}</DialogTitle>
              <DialogDescription className="mt-1">
                {t('invitations.description')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          {loading && (
            <div className="flex min-h-32 items-center justify-center text-muted-foreground">
              <LoaderCircle className="animate-spin" />
            </div>
          )}

          {!loading &&
            invitations.map((invitation) => {
              const busy = busyInvitation === invitation.id
              return (
                <div
                  key={invitation.id}
                  className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-muted/30 p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background">
                      <FolderLock className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="min-w-0 break-words text-sm font-semibold">
                          {invitation.folderTitle}
                        </p>
                        <Badge variant="outline">
                          {t('sharedSettings.role.member')}
                        </Badge>
                      </div>
                      <p className="mt-1 break-all text-xs leading-relaxed text-muted-foreground">
                        {t('invitations.invitedBy', {
                          email: invitation.inviterEmail,
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleResponse(invitation.id, false)}
                    >
                      <X data-icon="inline-start" />
                      {t('invitations.decline')}
                    </Button>
                    <Button
                      disabled={busy}
                      onClick={() => void handleResponse(invitation.id, true)}
                    >
                      {busy ? (
                        <LoaderCircle
                          data-icon="inline-start"
                          className="animate-spin"
                        />
                      ) : (
                        <Check data-icon="inline-start" />
                      )}
                      {t('invitations.accept')}
                    </Button>
                  </div>
                </div>
              )
            })}

          {!loading && invitations.length === 0 && !error && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {t('invitations.empty')}
            </p>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

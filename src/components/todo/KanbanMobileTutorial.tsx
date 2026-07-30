import { useEffect, useState } from 'react'
import { Grip, MoveHorizontal } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'
import {
  APP_TUTORIAL_COMPLETED_EVENT,
  APP_TUTORIAL_KEY,
  KANBAN_TUTORIAL_KEY,
  completeTutorial,
  isTutorialCompleted,
} from '@/lib/tutorial'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export function KanbanMobileTutorial() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let openTimer: number | null = null
    const maybeOpen = () => {
      if (
        window.matchMedia('(min-width: 768px)').matches ||
        isTutorialCompleted(KANBAN_TUTORIAL_KEY) ||
        !isTutorialCompleted(APP_TUTORIAL_KEY)
      ) {
        return
      }
      setOpen(true)
    }
    const openAfterAppTutorial = () => {
      openTimer = window.setTimeout(maybeOpen, 180)
    }

    maybeOpen()
    window.addEventListener(APP_TUTORIAL_COMPLETED_EVENT, openAfterAppTutorial)
    return () => {
      if (openTimer !== null) window.clearTimeout(openTimer)
      window.removeEventListener(
        APP_TUTORIAL_COMPLETED_EVENT,
        openAfterAppTutorial,
      )
    }
  }, [])

  const finish = () => {
    completeTutorial(KANBAN_TUTORIAL_KEY)
    setOpen(false)
  }

  return (
    <Dialog open={open}>
      <DialogContent
        showCloseButton={false}
        className="w-[calc(100%-1.5rem)] gap-5 sm:max-w-sm"
      >
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MoveHorizontal className="size-6" />
          </div>
          <DialogTitle>{t('kanbanTutorial.title')}</DialogTitle>
          <DialogDescription className="leading-relaxed">
            {t('kanbanTutorial.description')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-center gap-2" aria-hidden="true">
          {[0, 1, 2].map((column) => (
            <div
              key={column}
              className="flex h-20 w-16 items-center justify-center rounded-xl border bg-muted/30"
            >
              {column === 1 && <Grip className="size-5 text-muted-foreground" />}
            </div>
          ))}
        </div>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          {t('kanbanTutorial.dragHint')}
        </p>

        <DialogFooter>
          <Button className="w-full" onClick={finish}>
            {t('kanbanTutorial.gotIt')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

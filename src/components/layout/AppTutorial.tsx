import { useEffect, useState } from 'react'
import { Cloud, NotebookPen, Sparkles } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'
import {
  APP_TUTORIAL_KEY,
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
import { Progress } from '@/components/ui/progress'

const STEPS = [
  {
    icon: Sparkles,
    titleKey: 'tutorial.welcomeTitle',
    descriptionKey: 'tutorial.welcomeDescription',
  },
  {
    icon: NotebookPen,
    titleKey: 'tutorial.organizeTitle',
    descriptionKey: 'tutorial.organizeDescription',
  },
  {
    icon: Cloud,
    titleKey: 'tutorial.syncTitle',
    descriptionKey: 'tutorial.syncDescription',
  },
] as const

export function AppTutorial() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)
  const step = STEPS[stepIndex]
  const StepIcon = step.icon
  const isLastStep = stepIndex === STEPS.length - 1

  useEffect(() => {
    if (isTutorialCompleted(APP_TUTORIAL_KEY)) return
    const frame = window.requestAnimationFrame(() => setOpen(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const finish = () => {
    completeTutorial(APP_TUTORIAL_KEY)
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
            <StepIcon className="size-6" />
          </div>
          <DialogTitle>{t(step.titleKey)}</DialogTitle>
          <DialogDescription className="min-h-12 leading-relaxed">
            {t(step.descriptionKey)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Progress value={((stepIndex + 1) / STEPS.length) * 100} />
          <p className="text-center text-xs text-muted-foreground">
            {t('tutorial.step', {
              current: stepIndex + 1,
              total: STEPS.length,
            })}
          </p>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-2 sm:grid-cols-2">
          <Button variant="ghost" onClick={finish}>
            {t('tutorial.skip')}
          </Button>
          <Button
            onClick={() => {
              if (isLastStep) finish()
              else setStepIndex((current) => current + 1)
            }}
          >
            {isLastStep ? t('tutorial.start') : t('tutorial.next')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

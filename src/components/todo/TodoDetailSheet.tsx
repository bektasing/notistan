import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ImagePlus, LoaderCircle, Plus, Trash2, X } from 'lucide-react'

import type { Todo, TodoActions, TodoStatus } from '@/types'
import { useAuthStore } from '@/store/useAuthStore'
import { uploadImage } from '@/lib/image-upload'
import { useDebouncedCallback } from '@/hooks/use-debounced-callback'
import { useTranslation } from '@/hooks/use-translation'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface TodoDetailSheetProps {
  todo: Todo | null
  onClose: () => void
  actions: TodoActions
}

const TODO_STATUSES: Array<{ value: TodoStatus; labelKey: string }> = [
  { value: 'todo', labelKey: 'kanban.columnTodo' },
  { value: 'in-progress', labelKey: 'kanban.columnInProgress' },
  { value: 'done', labelKey: 'kanban.columnDone' },
]

export function TodoDetailSheet({ todo, onClose, actions }: TodoDetailSheetProps) {
  const { t } = useTranslation()
  const session = useAuthStore((s) => s.session)

  const [subtaskText, setSubtaskText] = useState('')
  const [details, setDetails] = useState('')
  const coverInputRef = useRef<HTMLInputElement>(null)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [coverError, setCoverError] = useState<string | null>(null)

  useEffect(() => {
    setDetails(todo?.details ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-sync when switching tasks, not on every keystroke
  }, [todo?.id])

  const debouncedSaveDetails = useDebouncedCallback((value: string) => {
    if (!todo) return
    actions.updateTodoDetails(todo.id, value)
  }, 400)

  const handleDetailsChange = (value: string) => {
    setDetails(value)
    debouncedSaveDetails(value)
  }

  const handleAddSubtask = () => {
    if (!todo) return
    const trimmed = subtaskText.trim()
    if (!trimmed) return
    actions.addSubtask(todo.id, trimmed)
    setSubtaskText('')
  }

  const handleCoverButtonClick = () => {
    if (!session) {
      setCoverError(t('todoDetail.errorSignInForCover'))
      return
    }
    coverInputRef.current?.click()
  }

  const handleCoverFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !todo || !session) return

    setCoverError(null)
    setUploadingCover(true)
    try {
      const url = await uploadImage(file, session.user.id)
      actions.setTodoCoverImage(todo.id, url)
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : t('editor.errorImageUploadFailed'))
    } finally {
      setUploadingCover(false)
    }
  }

  const subtasks = todo?.subtasks ?? []
  const completedCount = subtasks.filter((subtask) => subtask.isCompleted).length
  const progress =
    subtasks.length > 0 ? Math.round((completedCount / subtasks.length) * 100) : 0

  return (
    <Sheet open={Boolean(todo)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-4 overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-md">
        {todo && (
          <>
            <SheetHeader>
              <SheetTitle className="text-left">{todo.text}</SheetTitle>
              <SheetDescription className="text-left">
                {t('todoDetail.description')}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 px-4">
              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">{t('todoDetail.status')}</h4>
                <Select
                  value={todo.status}
                  onValueChange={(value) => {
                    if (value) actions.moveTodoStatus(todo.id, value as TodoStatus)
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {() =>
                        t(
                          TODO_STATUSES.find((status) => status.value === todo.status)
                            ?.labelKey ?? 'kanban.columnTodo',
                        )
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {TODO_STATUSES.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {t(status.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">{t('todoDetail.coverPhoto')}</h4>
                {todo.coverImage ? (
                  <div className="group relative overflow-hidden rounded-lg border border-border">
                    <img
                      src={todo.coverImage}
                      alt=""
                      className="h-32 w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={t('todoDetail.removeCoverAria')}
                      onClick={() => actions.setTodoCoverImage(todo.id, null)}
                      className="absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-md bg-background/80 hover:bg-destructive/10 hover:text-destructive sm:size-auto sm:p-1 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-fit"
                    disabled={uploadingCover}
                    onClick={handleCoverButtonClick}
                  >
                    {uploadingCover ? (
                      <LoaderCircle className="animate-spin" />
                    ) : (
                      <ImagePlus />
                    )}
                    {t('todoDetail.addCoverPhoto')}
                  </Button>
                )}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverFileChange}
                />
                {coverError && <p className="text-xs text-destructive">{coverError}</p>}
              </div>

              {subtasks.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <Progress value={progress} className="h-1.5" />
                  <span className="text-xs text-muted-foreground">
                    {t('todoDetail.subtasksCompleted', {
                      completed: completedCount,
                      total: subtasks.length,
                    })}
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">{t('todoDetail.subtasksHeading')}</h4>
                <div className="flex flex-col gap-1">
                  {subtasks.map((subtask) => (
                    <div
                      key={subtask.id}
                      className="group flex min-h-11 items-center gap-2 rounded-md px-1 py-1"
                    >
                      <Checkbox
                        checked={subtask.isCompleted}
                        onCheckedChange={() => actions.toggleSubtask(todo.id, subtask.id)}
                        aria-label={subtask.text}
                      />
                      <span
                        className={cn(
                          'flex-1 text-sm',
                          subtask.isCompleted && 'text-muted-foreground line-through',
                        )}
                      >
                        {subtask.text}
                      </span>
                      <button
                        type="button"
                        aria-label={t('todoDetail.deleteSubtaskAria')}
                        onClick={() => actions.deleteSubtask(todo.id, subtask.id)}
                        className="flex size-11 items-center justify-center rounded-md hover:bg-destructive/10 hover:text-destructive sm:size-auto sm:p-1 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                  {subtasks.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      {t('todoDetail.noSubtasks')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Input
                    value={subtaskText}
                    onChange={(e) => setSubtaskText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddSubtask()
                      }
                    }}
                    placeholder={t('todoDetail.addSubtaskPlaceholder')}
                    className="text-xs sm:h-8"
                  />
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    aria-label={t('todoDetail.addSubtaskAria')}
                    onClick={handleAddSubtask}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                <h4 className="text-sm font-medium">{t('todoDetail.notesHeading')}</h4>
                <Textarea
                  value={details}
                  onChange={(e) => handleDetailsChange(e.target.value)}
                  placeholder={t('todoDetail.notesPlaceholder')}
                  className="min-h-48 flex-1 font-mono text-xs"
                />
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ImagePlus, LoaderCircle, Plus, Trash2, X } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useAuthStore } from '@/store/useAuthStore'
import { uploadImage } from '@/lib/image-upload'
import { useDebouncedCallback } from '@/hooks/use-debounced-callback'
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
import { cn } from '@/lib/utils'

interface TodoDetailSheetProps {
  todoId: string | null
  onClose: () => void
}

export function TodoDetailSheet({ todoId, onClose }: TodoDetailSheetProps) {
  const todos = useStore((s) => s.todos)
  const addSubtask = useStore((s) => s.addSubtask)
  const toggleSubtask = useStore((s) => s.toggleSubtask)
  const deleteSubtask = useStore((s) => s.deleteSubtask)
  const updateTodoDetails = useStore((s) => s.updateTodoDetails)
  const setTodoCoverImage = useStore((s) => s.setTodoCoverImage)
  const session = useAuthStore((s) => s.session)

  const todo = todos.find((t) => t.id === todoId) ?? null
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
    updateTodoDetails(todo.id, value)
  }, 400)

  const handleDetailsChange = (value: string) => {
    setDetails(value)
    debouncedSaveDetails(value)
  }

  const handleAddSubtask = () => {
    if (!todo) return
    const trimmed = subtaskText.trim()
    if (!trimmed) return
    addSubtask(todo.id, trimmed)
    setSubtaskText('')
  }

  const handleCoverButtonClick = () => {
    if (!session) {
      setCoverError('Kapak fotoğrafı için önce bulut hesabınıza giriş yapın')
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
      setTodoCoverImage(todo.id, url)
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Görsel yüklenemedi')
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
      <SheetContent className="flex w-full flex-col gap-4 overflow-y-auto sm:max-w-md">
        {todo && (
          <>
            <SheetHeader>
              <SheetTitle className="text-left">{todo.text}</SheetTitle>
              <SheetDescription className="text-left">
                Görev detayları ve alt görevler
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 px-4">
              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">Kapak Fotoğrafı</h4>
                {todo.coverImage ? (
                  <div className="group relative overflow-hidden rounded-lg border border-border">
                    <img
                      src={todo.coverImage}
                      alt=""
                      className="h-32 w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Kapak fotoğrafını kaldır"
                      onClick={() => setTodoCoverImage(todo.id, null)}
                      className="absolute top-1.5 right-1.5 rounded-md bg-background/80 p-1 opacity-0 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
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
                    Kapak Fotoğrafı Ekle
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
                    {completedCount}/{subtasks.length} alt görev tamamlandı
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <h4 className="text-sm font-medium">Alt Görevler</h4>
                <div className="flex flex-col gap-1">
                  {subtasks.map((subtask) => (
                    <div
                      key={subtask.id}
                      className="group flex items-center gap-2 rounded-md px-1 py-1"
                    >
                      <Checkbox
                        checked={subtask.isCompleted}
                        onCheckedChange={() => toggleSubtask(todo.id, subtask.id)}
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
                        aria-label="Alt görevi sil"
                        onClick={() => deleteSubtask(todo.id, subtask.id)}
                        className="rounded-md p-1 opacity-0 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                  {subtasks.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Henüz alt görev yok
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
                    placeholder="Alt görev ekle..."
                    className="h-8 text-xs"
                  />
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    aria-label="Alt görev ekle"
                    onClick={handleAddSubtask}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                <h4 className="text-sm font-medium">Notlar (Markdown)</h4>
                <Textarea
                  value={details}
                  onChange={(e) => handleDetailsChange(e.target.value)}
                  placeholder="Kod parçacıkları, uzun notlar..."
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

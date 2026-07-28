import { useRef, useState, type DragEvent } from 'react'
import { ImagePlus, LoaderCircle } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

interface ImageDropDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onFileSelected: (file: File) => void
  uploading: boolean
  error: string | null
}

export function ImageDropDialog({
  open,
  onOpenChange,
  onFileSelected,
  uploading,
  error,
}: ImageDropDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragActive(false)
    if (uploading) return
    const file = e.dataTransfer.files?.[0]
    if (file) onFileSelected(file)
  }

  const openPicker = () => {
    if (!uploading) inputRef.current?.click()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Görsel Ekle</DialogTitle>
          <DialogDescription>Notunuza eklemek istediğiniz görseli seçin</DialogDescription>
        </DialogHeader>

        <div
          role="button"
          tabIndex={0}
          onClick={openPicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              openPicker()
            }
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={cn(
            'flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border p-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/40',
            dragActive && 'border-primary bg-primary/5',
            uploading && 'pointer-events-none opacity-60',
          )}
        >
          {uploading ? (
            <LoaderCircle className="size-8 animate-spin text-muted-foreground" />
          ) : (
            <ImagePlus className="size-8 text-muted-foreground" />
          )}
          <p className="text-sm text-muted-foreground">
            {uploading ? 'Görsel yükleniyor...' : 'Görseli buraya sürükleyin veya seçmek için tıklayın'}
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) onFileSelected(file)
          }}
        />

        {error && <p className="text-xs text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  )
}

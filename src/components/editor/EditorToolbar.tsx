import { ImagePlus, LoaderCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface EditorToolbarProps {
  onInsertImageClick: () => void
  uploadingImage: boolean
}

export function EditorToolbar({ onInsertImageClick, uploadingImage }: EditorToolbarProps) {
  return (
    <div className="flex items-center gap-1 px-2 py-1.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Görsel Ekle"
        title="Görsel Ekle"
        disabled={uploadingImage}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onInsertImageClick}
      >
        {uploadingImage ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}
      </Button>
    </div>
  )
}

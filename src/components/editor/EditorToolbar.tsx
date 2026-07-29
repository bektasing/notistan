import { ImagePlus, LoaderCircle, Mic, Square } from 'lucide-react'

import { useTranslation } from '@/hooks/use-translation'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EditorToolbarProps {
  onInsertImageClick: () => void
  uploadingImage: boolean
  onToggleDictation?: () => void
  isListening?: boolean
  dictationSupported?: boolean
}

export function EditorToolbar({
  onInsertImageClick,
  uploadingImage,
  onToggleDictation,
  isListening = false,
  dictationSupported = false,
}: EditorToolbarProps) {
  const { t } = useTranslation()

  return (
    <div className="flex items-center gap-1 px-2 py-1.5">
      {dictationSupported && onToggleDictation && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={isListening ? t('editor.stopDictation') : t('editor.startDictation')}
          title={isListening ? t('editor.stopDictation') : t('editor.startDictation')}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onToggleDictation}
          className={cn(isListening && 'text-destructive')}
        >
          {isListening ? <Square className="animate-pulse fill-current" /> : <Mic />}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t('editor.insertImage')}
        title={t('editor.insertImage')}
        disabled={uploadingImage}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onInsertImageClick}
      >
        {uploadingImage ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}
      </Button>
    </div>
  )
}

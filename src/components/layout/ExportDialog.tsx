import { useState } from 'react'
import { Download, FileJson, FileText } from 'lucide-react'

import { useStore } from '@/store/useStore'
import { useUIStore } from '@/store/useUIStore'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { exportAllDataAsJson, exportNoteAsMarkdown } from '@/lib/export'

export function ExportDialog() {
  const [open, setOpen] = useState(false)
  const groups = useStore((s) => s.groups)
  const notes = useStore((s) => s.notes)
  const todos = useStore((s) => s.todos)
  const activeItemId = useStore((s) => s.activeItemId)
  const activeView = useUIStore((s) => s.activeView)

  const activeNote =
    activeView === 'notes' ? notes.find((n) => n.id === activeItemId) : undefined

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Download data-icon="inline-start" />
        Dışa Aktar
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Veri Dışa Aktarma</DialogTitle>
            <DialogDescription>
              Notların ve görevlerin güvende — dilediğin zaman indirebilirsin.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              className="justify-start"
              onClick={() => {
                exportAllDataAsJson({ groups, notes, todos })
                setOpen(false)
              }}
            >
              <FileJson data-icon="inline-start" />
              Tüm Verileri JSON Olarak İndir
            </Button>
            <Button
              variant="outline"
              className="justify-start"
              disabled={!activeNote}
              onClick={() => {
                if (!activeNote) return
                exportNoteAsMarkdown(activeNote)
                setOpen(false)
              }}
            >
              <FileText data-icon="inline-start" />
              {activeNote
                ? `Açık notu Markdown olarak indir`
                : 'Markdown indirmek için bir not açın'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

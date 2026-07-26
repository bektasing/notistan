import { useState } from 'react'
import { Settings } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { APP_VERSION } from '@/lib/version'

export function SettingsDialog() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        variant="ghost"
        className="w-full justify-start"
        onClick={() => setOpen(true)}
      >
        <Settings data-icon="inline-start" />
        Ayarlar
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ayarlar</DialogTitle>
            <DialogDescription>Notistan hakkında</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Notistan sürüm {APP_VERSION}
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}

import { Columns3, Rows3, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface TableToolbarProps {
  onAddRow: () => void
  onDeleteRow: () => void
  onAddColumn: () => void
  onDeleteColumn: () => void
  onDeleteTable: () => void
}

export function TableToolbar({
  onAddRow,
  onDeleteRow,
  onAddColumn,
  onDeleteColumn,
  onDeleteTable,
}: TableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 px-2 py-1.5 text-xs">
      <span className="mr-1 text-muted-foreground">Tablo</span>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onAddRow}
      >
        <Rows3 data-icon="inline-start" />
        Satır Ekle
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onDeleteRow}
      >
        <Rows3 data-icon="inline-start" />
        Satır Sil
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onAddColumn}
      >
        <Columns3 data-icon="inline-start" />
        Sütun Ekle
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onDeleteColumn}
      >
        <Columns3 data-icon="inline-start" />
        Sütun Sil
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        className="text-destructive hover:text-destructive"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onDeleteTable}
      >
        <Trash2 data-icon="inline-start" />
        Tabloyu Sil
      </Button>
    </div>
  )
}

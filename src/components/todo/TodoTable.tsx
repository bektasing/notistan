import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { ArrowUpDown, Search } from 'lucide-react'

import type { Todo, TodoStatus } from '@/types'
import { useStore } from '@/store/useStore'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

interface TodoTableProps {
  groupId: string
  onOpenDetail: (id: string) => void
}

const STATUS_META: Record<TodoStatus, { label: string; className: string; rank: number }> = {
  todo: {
    label: 'Görevler',
    className: 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400',
    rank: 0,
  },
  'in-progress': {
    label: 'Devam Ediyor',
    className: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
    rank: 1,
  },
  done: {
    label: 'Tamamlandı',
    className: 'border-green-500/30 bg-green-500/10 text-green-600 dark:text-green-400',
    rank: 2,
  },
}

const dateFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function progressOf(todo: Todo) {
  const subtasks = todo.subtasks ?? []
  if (subtasks.length === 0) return 0
  const completed = subtasks.filter((subtask) => subtask.isCompleted).length
  return Math.round((completed / subtasks.length) * 100)
}

function SortableHeader({
  label,
  onClick,
  sorted,
}: {
  label: string
  onClick: () => void
  sorted: false | 'asc' | 'desc'
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      className="-ml-2 h-7 gap-1 px-2 text-xs font-medium"
    >
      {label}
      <ArrowUpDown className={cn('size-3', sorted && 'text-foreground')} />
    </Button>
  )
}

export function TodoTable({ groupId, onOpenDetail }: TodoTableProps) {
  const allTodos = useStore((s) => s.todos)
  const todos = allTodos.filter((todo) => todo.groupId === groupId)

  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])

  const filteredTodos = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return todos
    return todos.filter(
      (todo) =>
        todo.text.toLowerCase().includes(query) ||
        (todo.tags ?? []).some((tag) => tag.toLowerCase().includes(query)),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- todos is derived fresh each render from a stable selector; re-deriving on identity would defeat the memo
  }, [search, todos])

  const columns = useMemo<ColumnDef<Todo>[]>(
    () => [
      {
        id: 'text',
        accessorKey: 'text',
        header: ({ column }) => (
          <SortableHeader
            label="Görev Adı"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          />
        ),
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onOpenDetail(row.original.id)}
            className="text-left font-medium hover:underline"
          >
            {row.original.text}
          </button>
        ),
      },
      {
        id: 'status',
        accessorFn: (todo) => STATUS_META[todo.status].rank,
        header: ({ column }) => (
          <SortableHeader
            label="Durum"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          />
        ),
        cell: ({ row }) => {
          const meta = STATUS_META[row.original.status]
          return (
            <Badge variant="outline" className={meta.className}>
              {meta.label}
            </Badge>
          )
        },
      },
      {
        id: 'tags',
        accessorFn: (todo) => (todo.tags ?? []).join(', '),
        header: ({ column }) => (
          <SortableHeader
            label="Etiketler"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          />
        ),
        cell: ({ row }) => {
          const tags = row.original.tags ?? []
          if (tags.length === 0) {
            return <span className="text-xs text-muted-foreground">—</span>
          }
          return (
            <div className="flex flex-wrap gap-1">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-[10px]">
                  {tag}
                </Badge>
              ))}
            </div>
          )
        },
      },
      {
        id: 'progress',
        accessorFn: (todo) => progressOf(todo),
        header: ({ column }) => (
          <SortableHeader
            label="Alt Görev İlerlemesi"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          />
        ),
        cell: ({ row }) => {
          const subtasks = row.original.subtasks ?? []
          if (subtasks.length === 0) {
            return <span className="text-xs text-muted-foreground">Alt görev yok</span>
          }
          const completed = subtasks.filter((subtask) => subtask.isCompleted).length
          return (
            <div className="flex w-32 flex-col gap-1">
              <Progress value={progressOf(row.original)} className="h-1.5" />
              <span className="text-[11px] text-muted-foreground">
                {completed}/{subtasks.length}
              </span>
            </div>
          )
        },
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: ({ column }) => (
          <SortableHeader
            label="Oluşturulma Tarihi"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {dateFormatter.format(row.original.createdAt)}
          </span>
        ),
      },
    ],
    [onOpenDetail],
  )

  const table = useReactTable({
    data: filteredTodos,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border p-3">
        <div className="relative w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Görev veya etiket ara..."
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-sm text-muted-foreground"
                >
                  Görev bulunamadı
                </TableCell>
              </TableRow>
            )}
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

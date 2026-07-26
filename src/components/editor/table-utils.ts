const CELL_CLASS = 'border border-border px-3 py-2 align-top text-sm'
const TABLE_CLASS =
  'my-3 w-full table-fixed border-collapse overflow-hidden rounded-lg border border-border'

export function createTableHtml(rows = 3, cols = 3) {
  const rowHtml = `<tr>${Array.from(
    { length: cols },
    () => `<td class="${CELL_CLASS}"><br></td>`,
  ).join('')}</tr>`
  const body = Array.from({ length: rows }, () => rowHtml).join('')
  return `<table class="${TABLE_CLASS}"><tbody>${body}</tbody></table><p><br></p>`
}

export function getSelectedCell(root: HTMLElement): HTMLTableCellElement | null {
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0) return null
  let node: Node | null = selection.getRangeAt(0).startContainer
  while (node && node !== root) {
    if (node instanceof HTMLElement && (node.tagName === 'TD' || node.tagName === 'TH')) {
      return node as HTMLTableCellElement
    }
    node = node.parentNode
  }
  return null
}

function createCell() {
  const td = document.createElement('td')
  td.className = CELL_CLASS
  td.innerHTML = '<br>'
  return td
}

export function addRow(cell: HTMLTableCellElement) {
  const row = cell.closest('tr')
  if (!row) return
  const newRow = document.createElement('tr')
  for (let i = 0; i < row.cells.length; i++) {
    newRow.appendChild(createCell())
  }
  row.after(newRow)
}

export function addColumn(cell: HTMLTableCellElement) {
  const table = cell.closest('table')
  if (!table) return
  const cellIndex = cell.cellIndex
  table.querySelectorAll('tr').forEach((tr) => {
    const refCell = tr.cells[cellIndex]
    const newCell = createCell()
    if (refCell) refCell.after(newCell)
    else tr.appendChild(newCell)
  })
}

export function deleteRow(cell: HTMLTableCellElement) {
  const row = cell.closest('tr')
  const table = cell.closest('table')
  if (!row || !table) return
  const tbody = row.parentElement
  if (tbody && tbody.children.length > 1) {
    row.remove()
  } else {
    table.remove()
  }
}

export function deleteColumn(cell: HTMLTableCellElement) {
  const table = cell.closest('table')
  if (!table) return
  const cellIndex = cell.cellIndex
  const rows = Array.from(table.querySelectorAll('tr'))
  if ((rows[0]?.cells.length ?? 0) <= 1) {
    table.remove()
    return
  }
  rows.forEach((tr) => {
    tr.cells[cellIndex]?.remove()
  })
}

export function deleteTable(cell: HTMLTableCellElement) {
  cell.closest('table')?.remove()
}

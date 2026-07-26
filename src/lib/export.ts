import type { Group, Note, Todo } from '@/types'

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function slugify(text: string) {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöç\s-]/gi, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60)
  return slug || 'not'
}

function htmlToMarkdown(html: string): string {
  const container = document.createElement('div')
  container.innerHTML = html

  function walk(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent ?? ''
    }
    if (!(node instanceof HTMLElement)) return ''

    const children = Array.from(node.childNodes).map(walk).join('')

    switch (node.tagName) {
      case 'B':
      case 'STRONG':
        return `**${children}**`
      case 'I':
      case 'EM':
        return `_${children}_`
      case 'H2':
        return `\n## ${children}\n`
      case 'UL':
        return `\n${Array.from(node.children)
          .map((li) => `- ${walk(li).trim()}`)
          .join('\n')}\n`
      case 'OL':
        return `\n${Array.from(node.children)
          .map((li, index) => `${index + 1}. ${walk(li).trim()}`)
          .join('\n')}\n`
      case 'LI':
        return children
      case 'BR':
        return '\n'
      case 'TABLE': {
        const rows = Array.from(node.querySelectorAll('tr')).map((tr) =>
          Array.from(tr.children).map(
            (cell) => walk(cell).trim().replace(/\n/g, ' ') || ' ',
          ),
        )
        if (rows.length === 0) return ''
        const header = `| ${rows[0].join(' | ')} |`
        const divider = `| ${rows[0].map(() => '---').join(' | ')} |`
        const body = rows
          .slice(1)
          .map((row) => `| ${row.join(' | ')} |`)
          .join('\n')
        return `\n${header}\n${divider}\n${body}\n`
      }
      case 'P':
      case 'DIV':
        return `${children}\n`
      default:
        return children
    }
  }

  return walk(container).replace(/\n{3,}/g, '\n\n').trim()
}

export function exportNoteAsMarkdown(note: Note) {
  const title = note.title || 'Başlıksız not'
  const body = htmlToMarkdown(note.content)
  const tags = note.tags?.length ? `\n\n_Etiketler: ${note.tags.join(', ')}_` : ''
  const markdown = `# ${title}\n\n${body}${tags}\n`
  download(`${slugify(title)}.md`, markdown, 'text/markdown;charset=utf-8')
}

export function exportAllDataAsJson(data: {
  groups: Group[]
  notes: Note[]
  todos: Todo[]
}) {
  const payload = {
    exportedAt: new Date().toISOString(),
    ...data,
  }
  download(
    `notistan-export-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
  )
}

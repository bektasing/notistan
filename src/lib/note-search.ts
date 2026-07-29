export type NoteSearchTargetArea = 'title' | 'content' | 'tag'

export interface NoteContentMatch {
  occurrenceIndex: number
  lineNumber: number
  preview: string
}

const LINE_BREAKING_TAGS = new Set([
  'BLOCKQUOTE',
  'DIV',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'LI',
  'P',
  'PRE',
  'TR',
])

export function normalizeSearchText(value: string, locale: string) {
  return value.toLocaleLowerCase(locale)
}

export function isSearchableTextNode(node: Node, root: ParentNode) {
  const parent = node.parentElement
  if (!parent || !root.contains(parent)) return false
  return !parent.closest('.clipboard-box-toolbar, [data-action]')
}

function buildSearchableContent(html: string) {
  const document = new DOMParser().parseFromString(html, 'text/html')
  const segments: Array<{
    start: number
    end: number
    lineNumber: number
    text: string
  }> = []
  let text = ''
  let lineNumber = 1
  let lineHasContent = false

  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!isSearchableTextNode(node, document.body)) return
      const value = node.nodeValue ?? ''
      if (!value) return

      segments.push({
        start: text.length,
        end: text.length + value.length,
        lineNumber,
        text: value,
      })
      text += value

      const newLines = value.match(/\n/g)?.length ?? 0
      if (newLines > 0) {
        lineNumber += newLines
        lineHasContent = Boolean(value.slice(value.lastIndexOf('\n') + 1).trim())
      } else if (value.trim()) {
        lineHasContent = true
      }
      return
    }

    if (!(node instanceof Element)) return
    if (node.matches('.clipboard-box-toolbar, [data-action]')) return

    if (node.tagName === 'BR') {
      lineNumber += 1
      lineHasContent = false
      return
    }

    const breaksLine = LINE_BREAKING_TAGS.has(node.tagName)
    if (breaksLine && lineHasContent) {
      lineNumber += 1
      lineHasContent = false
    }

    node.childNodes.forEach(visit)

    if (breaksLine && lineHasContent) {
      lineNumber += 1
      lineHasContent = false
    }
  }

  document.body.childNodes.forEach(visit)
  return { text, segments }
}

function lineForOffset(
  segments: ReturnType<typeof buildSearchableContent>['segments'],
  offset: number,
) {
  const segment =
    segments.find(({ start, end }) => offset >= start && offset < end) ??
    segments.at(-1)
  if (!segment) return 1

  const offsetInSegment = Math.max(0, offset - segment.start)
  const newLinesBeforeMatch =
    segment.text.slice(0, offsetInSegment).match(/\n/g)?.length ?? 0
  return segment.lineNumber + newLinesBeforeMatch
}

function previewForOffset(text: string, offset: number, queryLength: number) {
  const radius = 58
  const start = Math.max(0, offset - radius)
  const end = Math.min(text.length, offset + queryLength + radius)
  const body = text.slice(start, end).replace(/\s+/g, ' ').trim()
  return `${start > 0 ? '…' : ''}${body}${end < text.length ? '…' : ''}`
}

export function findNoteContentMatches(
  html: string,
  query: string,
  locale: string,
  limit = 8,
): NoteContentMatch[] {
  const needle = normalizeSearchText(query.trim(), locale)
  if (!needle) return []

  const { text, segments } = buildSearchableContent(html)
  const haystack = normalizeSearchText(text, locale)
  const matches: NoteContentMatch[] = []
  let fromIndex = 0
  let occurrenceIndex = 0

  while (fromIndex <= haystack.length - needle.length && matches.length < limit) {
    const offset = haystack.indexOf(needle, fromIndex)
    if (offset === -1) break

    matches.push({
      occurrenceIndex,
      lineNumber: lineForOffset(segments, offset),
      preview: previewForOffset(text, offset, query.length),
    })
    occurrenceIndex += 1
    fromIndex = offset + Math.max(needle.length, 1)
  }

  return matches
}

export function findSearchableTextRange(
  root: HTMLElement,
  query: string,
  occurrenceIndex: number,
  locale: string,
) {
  const needle = normalizeSearchText(query.trim(), locale)
  if (!needle) return null

  const nodes: Array<{ node: Text; start: number; end: number }> = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let text = ''
  let currentNode = walker.nextNode()

  while (currentNode) {
    if (isSearchableTextNode(currentNode, root)) {
      const value = currentNode.nodeValue ?? ''
      if (value) {
        nodes.push({
          node: currentNode as Text,
          start: text.length,
          end: text.length + value.length,
        })
        text += value
      }
    }
    currentNode = walker.nextNode()
  }

  const haystack = normalizeSearchText(text, locale)
  let fromIndex = 0
  let matchOffset = -1

  for (let index = 0; index <= occurrenceIndex; index += 1) {
    matchOffset = haystack.indexOf(needle, fromIndex)
    if (matchOffset === -1) return null
    fromIndex = matchOffset + Math.max(needle.length, 1)
  }

  const matchEnd = matchOffset + query.trim().length
  const startNode = nodes.find(
    ({ start, end }) => matchOffset >= start && matchOffset < end,
  )
  const endNode = nodes.find(
    ({ start, end }) => matchEnd > start && matchEnd <= end,
  )
  if (!startNode || !endNode) return null

  const range = document.createRange()
  range.setStart(startNode.node, matchOffset - startNode.start)
  range.setEnd(endNode.node, matchEnd - endNode.start)
  return range
}

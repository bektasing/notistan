const MIN_CHARS = 300
const MIN_LINES = 6

const EXPAND_ICON =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>'
const EMBED_ICON =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>'

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function shouldBoxPastedText(text: string): boolean {
  if (!text.trim()) return false
  return text.length > MIN_CHARS || text.split('\n').length > MIN_LINES
}

export function createClipboardBoxHtml(text: string): string {
  return (
    `<div class="clipboard-box" data-clipboard-box="true" contenteditable="false">` +
    `<div class="clipboard-box-toolbar" contenteditable="false">` +
    `<span class="clipboard-box-toolbar-label">Yapıştırılan içerik</span>` +
    `<span class="clipboard-box-toolbar-actions">` +
    `<button type="button" class="clipboard-box-action" data-action="expand" title="Büyüt" aria-label="Büyüt">${EXPAND_ICON}</button>` +
    `<button type="button" class="clipboard-box-action" data-action="embed" title="Nota entegre et" aria-label="Nota entegre et">${EMBED_ICON}</button>` +
    `</span></div>` +
    `<div class="clipboard-box-body">${escapeHtml(text)}</div>` +
    `</div><p><br></p>`
  )
}

export function getClipboardBoxText(box: HTMLElement): string {
  return box.querySelector('.clipboard-box-body')?.textContent ?? ''
}

export function setClipboardBoxText(box: HTMLElement, text: string): void {
  const body = box.querySelector('.clipboard-box-body')
  if (body) body.textContent = text
}

export function dissolveClipboardBox(box: HTMLElement): void {
  const text = getClipboardBoxText(box)
  const p = document.createElement('p')
  p.innerHTML = escapeHtml(text).replace(/\n/g, '<br>')
  box.replaceWith(p)
}

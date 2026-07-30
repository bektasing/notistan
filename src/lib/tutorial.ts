export const APP_TUTORIAL_KEY = 'notistan-app-tutorial-v1'
export const KANBAN_TUTORIAL_KEY = 'notistan-kanban-tutorial-v1'
export const APP_TUTORIAL_COMPLETED_EVENT = 'notistan:app-tutorial-completed'

export function isTutorialCompleted(key: string) {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(key) === 'completed'
  } catch {
    return false
  }
}

export function completeTutorial(key: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, 'completed')
  } catch {
    // The tutorial can still close when storage is unavailable.
  }

  if (key === APP_TUTORIAL_KEY) {
    window.dispatchEvent(new Event(APP_TUTORIAL_COMPLETED_EVENT))
  }
}

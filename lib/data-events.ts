const DATA_CHANGED_EVENT = 'digitrails:data-changed'

export function emitDataChanged() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(DATA_CHANGED_EVENT))
}

export function subscribeToDataChanges(callback: () => void) {
  if (typeof window === 'undefined') {
    return () => {}
  }

  const listener = () => callback()

  window.addEventListener(DATA_CHANGED_EVENT, listener)

  return () => {
    window.removeEventListener(DATA_CHANGED_EVENT, listener)
  }
}
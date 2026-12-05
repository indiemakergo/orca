import { useCallback, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react'
import { BoundedMap } from '../../../../../../shared/collections/bounded-map'

// Sidebar tabs unmount the explorer; keep queries scoped to their workspace and host until reload.
const queries = new BoundedMap<string, string>({ maxEntries: 512 })
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useFileExplorerNameFilterQuery(
  worktreeId: string | null,
  ownerKey: string
): [string, Dispatch<SetStateAction<string>>] {
  const key = worktreeId ? JSON.stringify([worktreeId, ownerKey]) : null
  const getSnapshot = useCallback(() => (key ? (queries.peek(key) ?? '') : ''), [key])
  const query = useSyncExternalStore(subscribe, getSnapshot)
  const setQuery = useCallback<Dispatch<SetStateAction<string>>>(
    (value) => {
      if (!key) {
        return
      }
      const current = queries.peek(key) ?? ''
      const next = typeof value === 'function' ? value(current) : value
      if (next === current) {
        return
      }
      if (next) {
        queries.set(key, next)
      } else {
        queries.delete(key)
      }
      for (const listener of listeners) {
        listener()
      }
    },
    [key]
  )
  return [query, setQuery]
}

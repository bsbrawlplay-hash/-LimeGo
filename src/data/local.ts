import { demoWorkspace, emptyWorkspace, type Workspace } from './model'
import { friendNames } from '../components/Avatar'

export type Mode = 'local' | 'demo' | 'cloud'
export type Adapter = {
  read: () => Promise<Workspace>
  write: (next: Workspace) => Promise<void>
  listen: (receive: (data: Workspace) => void, fail: (reason: string) => void) => () => void
}
export function localAdapter(mode: 'local' | 'demo'): Adapter {
  const key = 'freewhen.v2.' + mode
  const parse = (raw: string | null) => {
    if (raw) {
      const data = JSON.parse(raw)
      if (data?.version === 2 && Array.isArray(data.profiles) && Array.isArray(data.events))
        return data as Workspace
      throw Error('Cannot open this version of the workspace. Your data was left in place.')
    }
    return mode === 'demo'
      ? demoWorkspace(friendNames, Intl.DateTimeFormat().resolvedOptions().timeZone)
      : emptyWorkspace()
  }
  let revision: string | null = null
  return {
    read: async () => {
      revision = localStorage.getItem(key)
      const data = parse(revision)
      if (!revision && mode === 'demo') {
        revision = JSON.stringify(data)
        localStorage.setItem(key, revision)
      }
      return data
    },
    write: async (next) => {
      if (localStorage.getItem(key) !== revision)
        throw Error('Another tab changed this workspace. Reload before editing.')
      const value = JSON.stringify(next)
      localStorage.setItem(key, value)
      revision = value
    },
    listen: (receive, fail) => {
      const update = (e: StorageEvent) => {
        if (e.key === key && e.newValue !== revision) {
          try {
            revision = e.newValue
            receive(parse(revision))
          } catch {
            fail('The saved workspace could not be opened.')
          }
        }
      }
      window.addEventListener('storage', update)
      return () => window.removeEventListener('storage', update)
    },
  }
}

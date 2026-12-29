import { at } from '../paths'
import { createContext, useContext, useEffect, useState } from 'react'
import type { Workspace, Profile } from '../data/model'
import type { Mode } from '../data/local'
export type PlanSeed = {
  title?: string
  activityId?: string
  when?: number
  minutes?: number
  people?: string[]
  fromDrop?: string
  fromRoom?: string
  wish?: string
  budget?: number
  currency?: string
  location?: string
  description?: string
}
export type AppState = {
  db: Workspace
  me: Profile
  mode: Mode
  friends: Profile[]
  path: string
  update: (fn: (data: Workspace, self: Profile) => void, message?: string, after?: () => void) => void
  saving: boolean
  issue: string
  notify: (message: string) => void
  switchUser: (id: string) => void
  plan: (options?: PlanSeed) => void
}
export const Hub = createContext<AppState | null>(null)
export function useApp() {
  return useContext(Hub)!
}
export function go(url: string, replace = false) {
  if (replace) history.replaceState(null, '', at(url))
  else history.pushState(null, '', at(url))
  window.dispatchEvent(new PopStateEvent('popstate'))
  scrollTo({ top: 0, behavior: 'instant' })
}
export function useTime(ms = 30000) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const tick = () => {
      if (!document.hidden) set(Date.now())
    }
    const interval = setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [ms])
  return now
}
export function chooseMode(mode: Mode, url = '/app') {
  sessionStorage.setItem('fw.mode', mode)
  location.assign(at(url))
}
export function intent(kind: 'plan' | 'save' | 'bucket', activityId: string, vibe = false) {
  sessionStorage.setItem('fw.intent', JSON.stringify({ kind, activityId, vibe }))
  chooseMode(
    sessionStorage.getItem('fw.mode') === 'demo'
      ? 'demo'
      : import.meta.env.VITE_SUPABASE_URL
        ? 'cloud'
        : 'local',
    kind === 'plan' ? '/app/plans' : kind === 'save' ? '/app/discover' : '/app/bucket-list',
  )
}

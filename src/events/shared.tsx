import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { XIcon } from '@phosphor-icons/react'
import type { Person, PlanEvent } from './domain'
export const tabs = ['Overview', 'Chat', 'Polls', 'Checklist', 'Expenses', 'Memories'] as const
export type Tab = (typeof tabs)[number]
export type EventPageProps = {
  event: PlanEvent
  viewer: Person
  people: Person[]
  onChange: (event: PlanEvent) => void
  onBack: () => void
  onPassport: () => void
  mode?: 'local' | 'demo' | 'cloud'
  locationAllowed?: boolean
  viewerZone?: string
  shareMemories?: boolean
  onBlock?: (personId: string) => void
  blocked?: string[]
  initialTab?: Tab
}
export type Session = EventPageProps & {
  host: boolean
  active: boolean
  cancelled: boolean
  now: number
  name: (id: string) => string
  go: (tab: Tab) => void
  confirm: (question: string, button: string, action: () => void) => void
}
export function stamp(
  time: number,
  zone?: string,
  options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  },
) {
  return new Date(time).toLocaleString('en-US', { ...options, timeZone: zone })
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useLayoutEffect(() => {
    const d = dialog.current!
    const old = document.documentElement.style.overflow
    d.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      d.close()
      document.documentElement.style.overflow = old
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      className="ev-modal"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <div className="ev-line">
          <h2 id={id}>{title}</h2>
          <button type="button" className="ev-round" aria-label="Close" onClick={close}>
            <XIcon weight="bold" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="ev-empty">
      <div className="ev-empty-art">{icon}</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  )
}
export function Choice({
  value,
  selected,
  onClick,
}: {
  value: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button type="button" className="ev-choice" aria-pressed={selected} onClick={onClick}>
      {value}
    </button>
  )
}
export function meter(value: number, max: number) {
  return Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)))
}

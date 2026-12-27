import { useRef, type MouseEvent, type ReactNode } from 'react'
export function Brand() {
  return (
    <a className="wordmark" href={location.pathname === "/" ? "#home" : "/"} aria-label="FreeWhen home">
      <svg className="brand-clock" aria-hidden="true" viewBox="0 0 56 59" width="44" height="46">
        <path d="M28 14Q28 -1 48 2Q45 16 28 14Z" fill="var(--forest)"/>
        <circle cx="26.5" cy="33" r="23.5" fill="var(--lime)" stroke="var(--forest)" strokeWidth="5"/>
        <path className="clock-hands" d="M29 20L26 33L36 38" fill="none" stroke="var(--forest)" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <b>freewhen<span>.</span></b>
    </a>
  )
}
export function Sun() {
  return (
    <svg className="sun" viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <path fill="currentColor" d="M31 20c1 6-2 11-8 12-6 1-11-3-11-9s4-11 10-11c5 0 8 3 9 8Z" />
      <path
        d="M22 2v5m9-2-2 4m9 2-5 3m9 6-5 1m3 9-5-2m-2 10-3-5m-7 9-.4-6M13 40l2-5m-10-2 5-4M2 23l5-1M4 13l5 2m2-10 3 5"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Arrow({ up = false }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 26 26" fill="none" aria-hidden="true" className={up ? 'arrow up' : 'arrow'}>
      <path
        d="M3.5 13H22M14 5l8 8-8 8"
        stroke="currentColor"
        strokeWidth="2.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Action({
  children,
  onClick,
  dark = false,
  up = false,
}: {
  children: ReactNode
  onClick: () => void
  dark?: boolean
  up?: boolean
}) {
  const ref = useRef<HTMLButtonElement>(null!)
  function magnet(e: MouseEvent) {
    const button = ref.current,
      b = button.getBoundingClientRect()
    button.style.setProperty('--mx', (e.clientX - b.left - b.width / 2) * 0.081 + 'px')
    button.style.setProperty('--my', (e.clientY - b.top - b.height / 2) * 0.14 + 'px')
  }
  return (
    <button
      className={'action' + (dark ? ' dark' : '')}
      type="button"
      ref={ref}
      onMouseMove={magnet}
      onMouseLeave={() => ref.current.removeAttribute('style')}
      onClick={onClick}
    >
      {children}
      <Arrow up={up} />
    </button>
  )
}

export function Underline() {
  return (
    <svg
      className="underline"
      viewBox="0 0 355 35"
      preserveAspectRatio="none"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M5 22C84 1 216-5 330 9c14 1 22 8 20 10-3 3-20 0-36-1C199 8 103 12 10 32 0 34-2 25 5 22Z" />
      <path d="M111 25C153 14 253 13 279 17c7 1 11 4 7 5-74-2-110 0-171 8-7 2-10-3-4-5Z" />
    </svg>
  )
}

import { at, routePath } from '../paths'
import { useRef, type MouseEvent, type ReactNode } from 'react'
export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <a
      className={'wordmark limego' + (dark ? ' on-dark' : '')}
      href={routePath() === '/' ? '#home' : at('/')}
      aria-label="LimeGo home"
    >
      <svg className="brand-clock" aria-hidden="true" viewBox="0 0 64 64">
        <path d="M14 22h-6m3 10H3m10 10H8" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
        <g transform="rotate(12 36 34)">
          <path className="lg-leaf" d="M34 14C35 3 45 0 55 1 54 10 47 17 34 14Z" fill="currentColor" />
          <path
            d="M31 16q1-6-5-10"
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M57 38C56 52 44 60 30 57 15 54 11 43 14 30 17 18 26 11 40 13 53 15 60 25 57 38Z"
            stroke="#153c2e"
            strokeWidth="4.2"
            fill="#c1fa4c"
          />
        </g>
        <g transform="rotate(-8 37 37)" fill="#153c2e">
          <rect x="29.5" y="28" width="4.8" height="7.4" rx="2.4" />
          <rect className="lg-wink" x="43" y="28" width="4.8" height="7.4" rx="2.4" />
          <path d="M31 40q7 9 15 0" fill="none" stroke="#153c2e" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M24.8 38h1.5" stroke="#ff7139" strokeWidth="3.8" strokeLinecap="round" />
        </g>
      </svg>
      <b>
        <svg aria-hidden="true" viewBox="0 0 216 50">
          <g fill="currentColor">
            <path d="M2 6H12V36H29V45H2Z" />
            <path d="M32 16H42V45H32Z" />
            <circle cx="37" cy="7" r="5.5" />
            <path d="M46 16H55V20C59 13 70 13 73 21 79 11 95 13 95 26V45H85V28Q85 23 81 23Q75 23 75 30V45H66V28Q66 23 62 23Q56 23 56 30V45H46Z" />
            <path
              fillRule="evenodd"
              d="M127 33H107C108 40 116 40 119 36L127 38C122 51 97 49 97 30 97 10 129 8 127 33ZM107 27H118C117 20 108 20 107 27Z"
            />
            <g transform="translate(6) skewX(-8)">
              <path d="M167 16L158 20C154 10 139 13 139 26 139 40 155 41 158 32H147L150 24H168C170 54 129 53 129 27 129 3 159-3 167 16Z" />
              <path
                fillRule="evenodd"
                d="M201 30.5A15.5 15.5 0 1 1 170 30.5A15.5 15.5 0 1 1 201 30.5M191.5 30.5A6 7.5 0 1 0 179.5 30.5A6 7.5 0 1 0 191.5 30.5"
              />
            </g>
          </g>
          <circle className="lg-stop" cx="208" cy="40" r="5.6" fill="#ff7139" />
        </svg>
      </b>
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

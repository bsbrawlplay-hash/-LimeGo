import { useId } from 'react'
import './look.css'

type Props = { accessory: string; className?: string; travel?: boolean }

// Pin positions share the 1620 × 1458 artboard used by both Limy renders.
export function CompanionLook({ accessory, className = '', travel = false }: Props) {
  const key = useId()
  const hat = accessory === 'Bucket hat'
  const head = hat || accessory === 'Crown'
  const travelPin = 'translate(455 915) rotate(-11) scale(.86)'
  const travelHat = 'translate(848 396) rotate(-7) scale(.96)'
  return (
    <span className={'fw-look ' + className}>
      <img
        src={travel ? '/art/travel.webp' : '/art/limy.webp'}
        alt={'Limy' + (accessory === 'Classic' ? '' : ' with ' + accessory.toLowerCase())}
      />
      {accessory !== 'Classic' && (
        <svg viewBox="0 0 1620 1458" aria-hidden="true">
          <defs>
            <linearGradient id={key + 'hat'} x1=".1" y1="0" x2=".8" y2=".8">
              <stop stopColor="#c1f7ff" />
              <stop offset=".61" stopColor="#73d9ed" />
              <stop offset="1" stopColor="#2da4bf" />
            </linearGradient>
            <linearGradient id={key + 'gold'} x1="0" y1=".1" x2=".5" y2="1">
              <stop stopColor="#fff8aa" />
              <stop offset=".7" stopColor="#ffda48" />
              <stop offset="1" stopColor="#ff952e" />
            </linearGradient>
          </defs>
          {head ? (
            <g
              transform={travel ? travelHat : 'translate(782 340) rotate(-5)'}
              stroke="#153c2e"
              strokeWidth="10"
              strokeLinejoin="round"
            >
              {hat ? (
                <>
                  <path
                    d="M-163 23Q-143-80-124-108Q-120-118-100-120Q24-140 109-116Q138-107 150-34L162 24Z"
                    fill={'url(#' + key + 'hat)'}
                  />
                  <path d="M-162-1Q-5-31 161-1L162 29H-163Z" fill="#fff6e3" />
                  <path
                    d="M-175 22Q-9-3 173 22L211 74Q226 115 143 96Q4 66-156 96Q-236 109-209 72Z"
                    fill={'url(#' + key + 'hat)'}
                  />
                  <circle r="27" cx="73" cy="-57" fill="#ffdf5d" />
                  <path d="M-106-76L-121-33" stroke="white" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <path
                    d="M-128 56L-174-129L-69-62L2-168L78-60L184-132L132 56Z"
                    fill={'url(#' + key + 'gold)'}
                  />
                  <path d="M-139 30Q0 9 140 30L144 76Q1 61-145 76Z" fill="#ffe878" />
                  {[-174, 2, 184].map((x, i) => (
                    <circle key={x} cx={x} cy={i === 1 ? -168 : -132} r="21" fill="#fff290" />
                  ))}
                  <path d="M0-84 28-38 0-9 -28-38Z" fill="#f77339" />
                </>
              )}
            </g>
          ) : (
            <g
              transform={travel ? travelPin : 'translate(1088 979) rotate(9)'}
              stroke="#fffdf8"
              strokeWidth="18"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              {accessory === 'Camera' && (
                <>
                  <path
                    d="M-106 71Q-136 71-136 41V-49Q-136-76-106-76H-67L-50-105H49L66-76H105Q137-76 137-48V41Q137 71 105 71Z"
                    fill="#153c2e"
                  />
                  <path d="M-127-30H126V34H-127Z" fill="#ff7438" stroke="none" />
                  <circle cx="11" r="65" fill="#153c2e" strokeWidth="11" />
                  <circle cx="11" r="45" fill="#83dcf5" stroke="none" />
                  <circle cx="-1" cy="-14" r="13" fill="#fff" stroke="none" />
                  <path d="M-100-52H-82" strokeWidth="10" />
                </>
              )}
              {accessory === 'Twin cherries' && (
                <>
                  <path d="M-64 30Q-65-54 0-102Q65-71 64 30" fill="none" strokeWidth="42" />
                  <path d="M-64 30Q-65-54 0-102Q65-71 64 30" fill="none" stroke="#153c2e" />
                  <path d="M-2-100Q28-180 115-125Q73-67-2-100Z" fill="#51c66c" />
                  <circle cx="-62" cy="37" r="61" fill="#e33745" />
                  <circle cx="62" cy="37" r="61" fill="#f74b52" />
                  <path d="M-95 27Q-94 10-75 10M43 23Q44 8 58 8" strokeWidth="11" fill="none" />
                </>
              )}
              {accessory === 'Heart pin' && (
                <>
                  <path d="M0 108C-232-42-68-169 0-75C68-169 232-42 0 108Z" fill="#f74250" />
                  <path d="M-90-30Q-91-59-60-62" fill="none" strokeWidth="14" />
                </>
              )}
              {accessory === 'Beach umbrella' && (
                <g transform="rotate(-25)">
                  <path d="M0-98V108" strokeWidth="38" />
                  <path d="M0-98V108" stroke="#153c2e" />
                  <path
                    d="M-134 0Q-111-112 0-112T134 0Q97-27 53 0Q0-27-53 0Q-97-27-134 0Z"
                    fill="#ff5462"
                  />
                  <path d="M-53 0Q-48-115 0-112Q48-115 53 0Q0-27-53 0Z" fill="#ffdb55" strokeWidth="6" />
                </g>
              )}
              {accessory === 'Plane pin' && (
                <path
                  d="M-40-35L-131-104L-84-120L33-65L78-96Q139-128 120-65L65-12L92 105L50 121L0 33L-68 74L-73 111L-102 116L-116 63L-150 18L-120 7L-91 15Z"
                  fill="#148bc2"
                />
              )}
            </g>
          )}
        </svg>
      )}
    </span>
  )
}

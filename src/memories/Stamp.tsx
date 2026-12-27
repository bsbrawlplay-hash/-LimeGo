import { useId } from 'react'
import type { PlanEvent } from '../events/domain'
import { stampFor } from './domain'

const emblems = {
  sun: (
    <>
      <circle r="14" />
      <path d="M0-26V-20M0 20V26M20 0H26M-20 0H-26M14-14L18-18M14 14L18 18M-14 14L-18 18M-14-14L-18-18" />
    </>
  ),
  waves: (
    <>
      <path d="M-23 5Q-18-2-12 5T0 5T12 5T24 5M-23 17Q-18 10-12 17T0 17T12 17T24 17M-13-4A13 13 0 0 1 13-4M0-23V-27M-17-17L-21-21M17-17L21-21" />
    </>
  ),
  pizza: (
    <>
      <path d="M-17-15Q0-24 17-15L0 22ZM-13-7Q0-13 13-7" />
      <path d="M-4-4H-3M3 1H4M-1 7H0" />
    </>
  ),
  ball: (
    <>
      <circle r="20" />
      <path d="M-9-5H-8M-1-12H0M1-2H2" />
    </>
  ),
  leaf: (
    <>
      <path d="M-12 11Q-23-10-11-17T21-22C23 6 7 24-12 11ZM-21 22L10-10M-4 3L-6-9M-9 8L4 7" />
    </>
  ),
  coffee: (
    <>
      <path d="M-19-6H11V3Q11 15-4 15T-19 3ZM11-4C27-10 26 7 11 8M-21 20H18M-11-12Q-17-17-11-22M0-12Q-5-17 0-22" />
    </>
  ),
  plane: (
    <path d="M-10-3 -23-15 -16-20 -1-10 10-18Q20-26 21-17L9-3 16 17 9 20-3 6-13 15-13 22-18 22-24 11-21 7-17 7Z" />
  ),
  star: (
    <path d="M-21-5Q-26-11-9-10L-3-21Q0-27 4-20L9-10Q33-11 14 3Q12 6 16 17Q15 23 1 14Q-19 28-15 14L-13 4Z" />
  ),
}
export function Stamp({ event, zone }: { event: PlanEvent; zone: string }) {
  const id = useId()
  const { label, art, color, angle } = stampFor(event)
  const date = new Date(event.start).toLocaleDateString('en-GB', {
    timeZone: zone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  return (
    <svg
      className="mp-stamp"
      viewBox="-60 -60 120 120"
      aria-hidden="true"
      style={{ color, transform: 'rotate(' + angle + 'deg)' }}
    >
      <defs>
        <path id={id + 'label'} d="M-39 0A39 39 0 0 1 39 0" />
        <path id={id + 'date'} d="M-47 0A47 47 0 0 0 47 0" />
      </defs>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <circle r="55" strokeWidth="3.3" />
        <circle r="51" strokeWidth=".95" />
        <circle r="33" strokeWidth="1.8" />
        <circle r="29" strokeDasharray=".5 3" strokeWidth="1" />
        <g strokeWidth="3.5">{emblems[art]}</g>
      </g>
      <g
        fill="currentColor"
        textAnchor="middle"
        fontFamily="Arial,sans-serif"
        fontWeight="900"
        fontSize="10.5"
        letterSpacing="1.3"
      >
        <text>
          <textPath href={'#' + id + 'label'} startOffset="50%">
            {label.toUpperCase()}
          </textPath>
        </text>
        <text letterSpacing="1.5">
          <textPath href={'#' + id + 'date'} startOffset="50%">
            {date.toUpperCase()}
          </textPath>
        </text>
        <path d="M-42-4L-38 2L-42 8L-46 2ZM42-4L38 2L42 8L46 2Z" />
      </g>
    </svg>
  )
}

export function Cover() {
  return (
    <div className="mp-cover" aria-hidden="true">
      <div className="mp-emboss">
        <div>
          freewhen<span>.</span>
        </div>
        <svg viewBox="0 0 160 136" fill="none">
          <g stroke="currentColor" strokeWidth="1.6" opacity=".78">
            {[0, 1, 2, 3, 4].map((i) => (
              <ellipse key={i} cx="80" cy="75" rx="57" ry={10 + i * 9} transform="rotate(-20 80 75)" />
            ))}
            <path
              d="M23 46L15 41M20 61L5 58M30 35L25 26M142 80L154 86M145 65L153 64M137 96L141 101"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
          <path fill="currentColor" d="M81 41Q81 13 121 15Q117 42 81 41Z" />
          <circle cx="79" cy="76" r="32" stroke="currentColor" strokeWidth="7" fill="#154d38" />
          <path
            d="M82 58L78 76L92 83"
            stroke="currentColor"
            strokeWidth="7.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <strong>Passport</strong>
        <small>MEMORY COLLECTION</small>
        <svg width="36" viewBox="0 0 36 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="1" y="1" width="34" height="22" rx="3" />
          <circle cx="18" cy="12" r="6" />
          <path d="M1 12H12M24 12H35" />
        </svg>
      </div>
    </div>
  )
}

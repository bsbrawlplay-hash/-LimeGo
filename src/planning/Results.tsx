import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'
import { Avatar, friendNames } from '../components/Avatar'
import { guestId, timeLabel, type Match, type Participant } from './schedule'

const outline = Array.from({ length: 28 }, (_, index) => {
  const angle = (Math.PI * index) / 14
  const radius = index % 2 ? 22 : 30
  return [32 + radius * Math.sin(angle), 32 - radius * Math.cos(angle)]
}).join(' ')

export function Sunny({ happy = true }: { happy?: boolean }) {
  return (
    <svg className="fw-sunny" viewBox="0 0 64 64" aria-hidden="true">
      <polygon
        points={outline}
        fill="currentColor"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <g transform="rotate(-12 32 32)" fill="var(--forest)">
        <ellipse cx="26" cy="26" rx="2.3" ry="4.2" />
        <ellipse cx="38" cy="26" rx="2.3" ry="4.2" />
        <path
          d={happy ? 'M20 35c3 14 21 14 24 0' : 'M25 39q9-4 14 0'}
          stroke="var(--forest)"
          fill="none"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}

export function Portraits({ ids, host = 'You' }: { ids: number[]; host?: string }) {
  return (
    <span
      className="fw-portraits"
      role="img"
      aria-label={ids.map((id) => (id === guestId ? host : friendNames[id])).join(', ')}
    >
      {ids.map((id) => (
        <span
          key={id}
          className="fw-portrait"
          aria-hidden="true"
          title={id === guestId ? host : friendNames[id]}
        >
          {id === guestId ? (
            <span>{host === 'You' ? host : Array.from(host)[0]?.toUpperCase()}</span>
          ) : (
            <Avatar index={id} size={48} />
          )}
        </span>
      ))}
    </span>
  )
}

interface ResultProps {
  people: Participant[]
  match: Match | null
  reset?: () => void
}

export function Result({ people, match, reset }: ResultProps) {
  const empty = !people[0].free.length
  const everyone = match?.ids.length === people.length
  const status = match
    ? everyone
      ? 'Everyone’s free!'
      : match.ids.length + ' of ' + people.length + ' can make it'
    : empty
      ? 'Try the green squares.'
      : 'Try a different hour.'
  const title = match ? timeLabel(match) : empty ? 'When are you free?' : 'No overlap yet'
  return (
    <div className="fw-result" data-all={everyone}>
      <Sunny key={String(everyone)} happy={!!match} />
      <span role="status" aria-atomic="true">
        <strong>{title}</strong>
        <span>{status}</span>
      </span>
      {reset && (
        <button
          type="button"
          className="fw-reset"
          onClick={reset}
          aria-label="Reset demo hours"
          title="Reset demo hours"
        >
          <ArrowCounterClockwiseIcon size={17} weight="bold" aria-hidden="true" />
          <span>Reset</span>
        </button>
      )}
    </div>
  )
}

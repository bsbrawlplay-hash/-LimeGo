import { useState } from 'react'
import { AvailabilityGrid } from './AvailabilityGrid'
import { Portraits, Result } from './Results'
import { bestTime, guestId, nextMonday, sampleWeek, weekLabel } from './schedule'

export function AvailabilityDemo() {
  const [monday] = useState(() => nextMonday())
  const [people, setPeople] = useState(sampleWeek)
  return (
    <div className="fw-calendar">
      <span className="fw-binding" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <div className="fw-week-heading">
        <div>
          <span className="fw-caption">Demo week</span>
          <h3>{weekLabel(monday)}</h3>
        </div>
        <Portraits ids={people.map((person) => person.id)} />
      </div>
      <AvailabilityGrid
        monday={monday}
        people={people}
        activeId={guestId}
        onChange={(free) => setPeople((prev) => [{ id: guestId, free }, ...prev.slice(1)])}
      />
      <Result people={people} match={bestTime(people)} reset={() => setPeople(sampleWeek())} />
    </div>
  )
}

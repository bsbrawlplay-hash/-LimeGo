import { useId } from 'react'
import { ActivityIcon, activities as original, type Activity as Existing } from '../sections/ActivityIcon'
import type { Activity } from './catalog'
const forest = '#153c2e',
  orange = '#ff7139',
  gold = '#ffdf58',
  lime = '#c1fa4c',
  sky = '#83dcf5',
  paper = '#fffdf8'
const additions = {
  Snack: (
    <>
      <path d="M12 20h24L24 44Z" fill="#f6a04f" />
      <path d="m17 25 10 10m-4-9 6 6m2-7-10 10" strokeWidth="1.6" />
      <path d="M10 17C7 4 32-5 38 15q8 6 0 10-7 3-10-2-6 6-10 0-11 7-11-2 0-4 3-4Z" fill="#ffad9d" />
      <path d="m17 14 3-3m5 6 3 1" stroke={paper} />
    </>
  ),
  Camera: (
    <>
      <path fill={orange} d="M6 13h8l4-5h12l3 5h9q4 0 4 5v17q0 5-5 5H7q-5 0-5-5V18q0-5 4-5Z" />
      <path fill={gold} d="M2 19h44v14H2z" />
      <circle cx="25" cy="26" r="11" fill={paper} />
      <circle cx="25" cy="26" r="7" fill={sky} />
      <circle cx="22" cy="23" r="1.8" fill="white" stroke="none" />
      <path d="M8 16h3" />
    </>
  ),
  Picnic: (
    <>
      <path d="M12 26q0-41 24 0" fill="none" strokeWidth="6" />
      <path d="M12 26q0-41 24 0" fill="none" stroke={gold} strokeWidth="2" />
      <path fill="#eca548" d="m5 20 4 19q0 2 4 2h22q4 0 4-2l4-19z" />
      <path d="m16 26 1 11m7-11v11m8-11-1 11" strokeWidth="2" stroke="#ab6130" />
      <rect x="2" y="17" width="44" height="6" rx="3" fill={gold} />
      <path d="M7 17h23L18 32z" fill={orange} />
      <path d="m13 19 6 8m6-8-8 6" stroke={paper} strokeWidth="2" />
    </>
  ),
  Map: (
    <>
      <path fill={sky} d="M4 12 17 5l14 6 13-6v31l-13 7-14-6-13 6Z" />
      <path fill={lime} d="M17 5v32L4 43V12Zm14 6 13-6v31l-13 7Z" />
      <path d="M8 33q8-8 15-5t16-8" fill="none" strokeDasharray="2 4" />
      <path fill={orange} d="M21 13q0-14 14-10 12 5-3 23Z" />
      <circle cx="31" cy="12" r="4" fill={paper} />
    </>
  ),
  Kite: (
    <>
      <path d="m15 34 4-28 26 7-8 21Z" fill={gold} />
      <path d="M19 6 37 34l-14-6L45 13Z" fill={orange} />
      <path d="M15 34 45 13M19 6 37 34M15 34q0 11-11 8" fill="none" />
      <path d="M8 29 11 39l6-1Z" fill={sky} />
    </>
  ),
  Puzzle: (
    <path
      fill={orange}
      d="M4 11h12c-7-12 18-12 11 0h11v10c11-6 12 16 0 11v11H26c6-12-16-12-11 0H4V31c13 6 13-16 0-10Z"
    />
  ),
  Book: (
    <>
      <path fill={lime} d="M3 9q12-4 21 4 9-8 21-4v29q-10-2-21 3-11-5-21-3Z" />
      <path fill={paper} d="M7 5q10-2 17 6 8-8 17-6v29q-9-1-17 5-9-6-17-5Z" />
      <path d="M24 11v27M12 14l6 2m-6 4 6 2m-6 4 6 2" fill="none" />
      <path d="M31 7v16l3-4 3 2V6Z" fill={orange} />
    </>
  ),
  Music: (
    <>
      <circle cx="24" cy="24" r="21" fill="#254257" />
      <circle cx="24" cy="24" r="10" fill={orange} />
      <circle cx="24" cy="24" r="2.7" fill={gold} />
      <path d="M8 23q1-10 11-14m21 16q-1 10-11 14" stroke={paper} fill="none" />
    </>
  ),
  Paint: (
    <>
      <path d="M44 23C44-1 4-2 3 22 1 40 24 49 34 40c6-6-11-10-2-15 5-3 12 7 12-2Z" fill="#fff0bb" />
      <circle cx="15" cy="17" r="4.6" fill={orange} />
      <circle cx="27" cy="12" r="4" fill={lime} />
      <circle cx="13" cy="29" r="4" fill={sky} />
      <path fill={orange} d="M23 37 41 1l3 3-17 34Z" />
      <path fill={gold} d="M30 34q1 12-15 10 4-1 5-7 1-6 10-3Z" />
    </>
  ),
}
export function SymbolArt({ name }: { name: string }) {
  if (original.some((n) => n === name)) return <ActivityIcon activity={name as Existing} />
  if (!(name in additions)) return <ActivityIcon activity="Anything" />
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      stroke={forest}
      strokeWidth="2.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {additions[name as keyof typeof additions]}
    </svg>
  )
}
function Palm({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ' ' + Math.abs(scale) + ')'}>
      <path fill={forest} d="M-3 168Q18 75 0 0Q42 58 22 168Z" />
      <g fill={forest}>
        <path d="M0 0Q-51-2-83 53q18-4 31-14l6-15 1 11 17-13 3-12 2 9Z" />
        <path d="M0 0Q-37-43-93-12l23 2 14-9-6 10 24 3 11-5-2 5Z" />
        <path d="M0 0Q-3-54-55-64l9 14 12 2-8 3 22 22Z" />
        <path d="M0 0Q27-43 71-31L55-20l-15-2 7 6-13 6-15-1 6 3Z" />
        <path d="M0 0Q72-19 100 36L76 29l-10-13 2 11-26-9-4-9-3 8Z" />
        <path d="M0 0Q52 16 48 63L35 50l-3-15-3 10Z" />
      </g>
    </g>
  )
}
function PicnicScene() {
  return (
    <>
      <path d="M0 135Q45 98 98 124T204 124Q259 100 340 141V210H0Z" fill="#de7155" />
      <path fill="#148984" d="M0 144h340v66H0z" />
      <path fill={gold} d="m131 145 62 2-50 3 63 3-40 6-48-5 23-3Z" />
      <path d="M0 146Q75 187 176 181Q277 181 340 158V210H0Z" fill="#ffd890" />
      <Palm x={37} y={34} scale={0.84} />
      <Palm x={301} y={89} scale={-0.52} />
      <path fill={forest} d="M0 147q39-1 47 13T114 181l172-5q45-7 54-30v64H0Z" />
      <path fill="#4aa661" d="M0 185q33-15 74-9l210-4q33-5 56 8v30H0Z" />
      <path fill={paper} d="M93 171h135l58 30H31Z" />
      <path
        opacity=".76"
        d="M103 173 62 201m53-28-32 28m45-28-24 28m36-28-15 28m27-28-6 28m19-28 2 28m9-28 14 28m-1-28 22 28m-10-28 32 28m-17-28 40 28"
        stroke="#ed5637"
        strokeWidth="10"
      />
      <path d="M83 176h155M69 184h183M46 195h226" stroke="#ea4132" strokeWidth="5" opacity=".6" />
      <g transform="translate(120 151)">
        <path d="M9 1q11-45 34 0M27 3q12-42 32 0" stroke="#763b29" fill="none" strokeWidth="4" />
        <path d="M59 1q14-43 22-41t-4 15L68 5Z" fill="#e89e2c" />
        <path d="M68-25l5 3m-9 3 6 3m-9 4 6 3" stroke="#91522a" strokeWidth="2.5" />
        <path d="M-3 1h72l-5 32H3Z" fill="#c6782e" />
        <path d="M-8 0h82v9H-8zM0 18h66v5H0zM4 28h61v4H4Z" fill="#ffb644" />
        <path fill="#914323" d="M42 9h7v24h-7zm15 0h5v24h-5z" />
        <path d="M-6 0q10-6 33 0l4 21L5 22Z" fill={paper} />
        <path d="m4 0 5 22m4-23 5 22m4-22 5 22" stroke="#f66144" strokeWidth="4" />
      </g>
      <circle cx="96" cy="182" r="8" fill={orange} />
      <circle cx="109" cy="186" r="8" fill="#ffab22" />
      <path d="M94 176q-14-9-22 0 11 4 22 0" fill={forest} />
      <g transform="translate(218 185) rotate(-17)">
        <path d="M-20 0a20 20 0 0 0 40 0Z" fill="#055d3a" />
        <path d="M-17 0a17 17 0 0 0 34 0Z" fill="#fff5c6" />
        <path d="M-15 0a15 15 0 0 0 30 0Z" fill="#fa513c" />
        <path d="M-9 4h2m7 3h2m4-3h2" stroke={forest} strokeWidth="2" />
      </g>
    </>
  )
}
function Sky({ night }: { night: boolean }) {
  return (
    <>
      <circle cx="160" cy="104" r="50" fill={night ? '#fff0b1' : '#fff5b2'} />
      {night && <circle cx="138" cy="86" r="45" fill="#52528c" />}
      {night ? (
        Array.from({ length: 29 }, (_, i) => (
          <circle
            key={i}
            cx={(123 * i) % 340}
            cy={8 + (92 * ((i * 31) % 100)) / 100}
            r={i % 3 ? 1 : 2}
            fill={paper}
          />
        ))
      ) : (
        <>
          <path
            d="M59 65q14-2 17-8T100 54q13 2 27 12ZM251 95q6-4 11-11t25 2q7-17 30 10Z"
            fill="#fff8d7"
            opacity=".82"
          />
          <path
            d="M153 57q8-5 14 2 2-9 13-11m5 26q4-5 9 0 3-6 10-7m14-28q5-3 9 1 3-6 11-5"
            stroke={forest}
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}
    </>
  )
}
const colorways = [
  ['#ffc340', '#ff8663', '#ff7951', '#fffaac'],
  ['#5ec1f7', '#98f1ef', '#2990be', '#ffd878'],
  ['#911d47', '#ff8272', '#dd6146', '#ffe476'],
  ['#7fb751', '#cee762', '#3eab79', '#ffda85'],
]
export function Postcard({ activity: a }: { activity: Activity }) {
  const id = useId()
  const first = a.id === 'sunset-picnic'
  const night = ['Movies', 'Music', 'Gaming', 'Star'].includes(a.icon)
  const outdoors = a.location === 'Outdoor' || a.icon === 'Map'
  const [top, bottom, ridge, ground] =
    colorways[first ? 0 : [...a.id].reduce((n, c) => n + c.charCodeAt(0), 0) % colorways.length]
  return (
    <svg className="ds-postcard" viewBox="0 0 340 210" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={night ? '#26385c' : top} />
          <stop offset={1} stopColor={night ? '#c57bb8' : bottom} />
        </linearGradient>
      </defs>
      <path d="M0 0H340V210H0Z" fill={'url(#' + id + ')'} />
      <Sky night={night} />
      {first ? (
        <PicnicScene />
      ) : (
        <>
          {outdoors || night ? (
            <>
              <path fill={ridge} d="M0 91 68 61 129 128 215 116 296 67 340 77V210H0Z" />
              <path fill={forest} d="M0 59q60 77 112 77t110 8q77 5 118-60v126H0Z" />
              <path fill={ground} d="M0 180Q166 144 340 181V210H0Z" />
              <Palm x={22} y={47} scale={0.86} />
              <Palm x={318} y={82} scale={-0.68} />
            </>
          ) : (
            <>
              <path d="M0 140h340v70H0Z" fill={ground} />
              <path
                stroke={paper}
                strokeWidth="2"
                opacity=".7"
                d="M0 151h340M0 172h340M0 203h340M50 140l-70 70m110-70-46 70m89-70-18 70m55-70v70m35-70 18 70m22-70 46 70m-6-70 70 70"
              />
              <path
                fill="#fffce7"
                opacity=".78"
                d="M0 0h58q8 74-40 117l20 36H0ZM340 0h-58q-8 74 40 117l-20 36h38Z"
              />
            </>
          )}
          <ellipse cx="171" cy="178" rx="63" ry="8" fill={forest} opacity=".25" />
          <g
            transform={
              'translate(170 111) rotate(' + (a.title.length % 2 ? 10 : -9) + ') translate(-69 -69)'
            }
          >
            <foreignObject width="138" height="138">
              <div className="ds-stamp">
                <SymbolArt name={a.icon} />
              </div>
            </foreignObject>
          </g>
          {[
            [69, 90],
            [268, 47],
            [254, 123],
          ].map(([x, y], i) => (
            <path
              key={i}
              transform={'translate(' + x + ' ' + y + ')'}
              fill={paper}
              d="M0-14Q1 0 12 0 1 1 0 14-1 1-12 0-1 0 0-14Z"
            />
          ))}
        </>
      )}
    </svg>
  )
}

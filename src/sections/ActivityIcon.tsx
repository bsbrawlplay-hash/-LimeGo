const ink = '#153C2E'
const orange = '#FF7738'
const cream = '#FFFDF8'
const yellow = '#FFDB53'
const blue = '#83DCF5'

const icons = {
  Coffee: (
    <g transform="rotate(8 24 24)">
      <path fill={cream} d="M35 15C50 10 47 33 32 30L33 25C41 26 43 17 35 20Z" />
      <path fill={orange} d="M5 12H37L35 29C34 43 11 45 8 29Z" />
      <ellipse cx="21" cy="12" rx="16" ry="6" fill={cream} />
      <ellipse cx="21" cy="13" rx="12" ry="3.5" fill="#763916" stroke="none" />
      <path stroke="#FBEACA" strokeWidth="2" d="M16 13Q18 15 25 12" fill="none" />
      <path stroke="#FFBF71" d="M12 22L13 28" />
      <path fill={yellow} stroke="none" d="M18 23Q20 19 24 23C31 18 33 26 24 31Q16 26 18 23Z" />
    </g>
  ),
  Gaming: (
    <g transform="rotate(-12 24 24)">
      <path fill={blue} d="M19 12Q9 7 6 20C-2 43 5 45 15 33H33C44 46 49 41 42 20Q38 6 29 12Z" />
      <path fill={cream} d="M20 10Q10 5 7 18C3 35 7 36 16 29H32C42 38 45 34 41 18Q38 5 28 10Z" />
      <path d="M11 20H20M15.5 15.5V24.5" strokeWidth="4" />
      <path d="M22 26H26" />
      <circle cx="31" cy="22" r="3" fill={yellow} />
      <circle cx="36" cy="17" r="3" fill={orange} />
    </g>
  ),
  Food: (
    <g transform="rotate(14 24 24)">
      <path fill={yellow} d="M5 10Q23 1 43 10L36 24V30Q33 35 31 31L24 45L18 34Q14 41 13 35V26Z" />
      <path fill="#ED8B38" d="M4 8Q21 0 43 8C49 12 43 17 39 15Q23 9 9 15C3 18 0 11 4 8Z" />
      <path
        stroke="none"
        fill="#F0462F"
        d="M13 21a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M27 18a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M22 30a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0"
      />
    </g>
  ),
  Walking: (
    <g transform="rotate(-15 24 24)">
      <path fill={cream} d="M3 36L4 20L24 12Q28 21 42 26C46 28 47 36 43 38Q25 41 3 36Z" />
      <path
        fill="#57C994"
        d="M3 31L4 14Q4 11 8 12Q15 21 21 11Q24 7 27 12Q30 19 41 24Q45 26 45 31Q29 36 3 31Z"
      />
      <path d="M22 18L28 15M27 22L33 19" fill="none" />
      <path d="M9 26L12 19L24 25L20 30Z" fill={yellow} />
      <path d="M35 23Q34 28 40 31L45 30Q45 24 35 23" fill={cream} />
    </g>
  ),
  Movies: (
    <g transform="rotate(9 24 24)">
      <path fill="#FFCB50" d="M9 25Q-2 13 9 12Q8 2 17 6Q22-2 30 5Q39 3 38 11Q48 12 39 25Z" />
      <path fill="#FFF3C3" d="M9 26Q3 17 12 16Q13 8 20 14Q25 5 30 13Q39 12 38 26Z" />
      <path fill={cream} d="M7 19Q22 22 41 19L36 42Q25 45 12 42Z" />
      <path
        fill="#F95435"
        stroke="none"
        d="M11 21L15 42L20 43L17 22ZM22 22V43H27V22ZM31 22L28 43L34 42L37 21Z"
      />
    </g>
  ),
  Basketball: (
    <g transform="rotate(28 24 24)">
      <circle cx="24" cy="24" r="20" fill={orange} />
      <path d="M24 4V44M4 24H44M10 10Q23 24 10 38M38 10Q25 24 38 38" strokeWidth="2.8" fill="none" />
      <path stroke="#FFAE69" d="M16 11L20 9" />
    </g>
  ),
  'Road trip': (
    <g transform="rotate(-6 24 24)">
      <path fill={orange} d="M3 29Q2 24 9 23L14 13Q16 10 27 11Q31 10 37 22Q46 23 46 31V36H3Z" />
      <path fill={blue} d="M16 15L12 23H33L28 15ZM22 15V23" />
      <circle cx="13" cy="36" r="5.5" fill={ink} />
      <circle cx="36" cy="36" r="5.5" fill={ink} />
      <path d="M13 36H13.1M36 36H36.1" strokeWidth="4" stroke={cream} />
      <path d="M40 27H45" strokeWidth="4" stroke={yellow} />
    </g>
  ),
  Anything: (
    <g transform="rotate(-14 24 24)">
      <path
        fill={yellow}
        d="M20 6Q24-2 28 6L32 15L42 16Q50 18 43 24L36 30L38 41Q38 47 32 43L24 38L15 43Q8 47 10 39L12 30L4 23Q-1 17 6 16L16 15Z"
      />
      <path d="M19 20V23M29 20V23M19 28Q24 34 29 28" strokeWidth="3" fill="none" />
    </g>
  ),
}

export type Activity = keyof typeof icons
export const activities = Object.keys(icons) as Activity[]

export function ActivityIcon({ activity }: { activity: Activity }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width="32"
      height="32"
      stroke={ink}
      strokeWidth="2.3"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {icons[activity]}
    </svg>
  )
}

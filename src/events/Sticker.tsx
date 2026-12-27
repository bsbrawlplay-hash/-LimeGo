import type { Sticker as Style } from './domain'
const labels: Record<Style, string> = {
  Happy: 'Yay!',
  Sleepy: 'zzz',
  Dance: 'Let’s go!',
  Cool: 'Easy.',
  Packed: 'Ready!',
  Late: 'Almost!',
  Celebrate: 'We did it!',
  Lemonade: 'Cheers!',
}

// Compact, inked sticker poses drawn separately from the full WebGL model.
export function LimySticker({ pose, size = 118 }: { pose: Style; size?: number }) {
  const asleep = pose === 'Sleepy',
    late = pose === 'Late',
    party = pose === 'Celebrate' || pose === 'Dance'
  return (
    <svg
      viewBox="0 0 150 146"
      width={size}
      height={size}
      role="img"
      aria-label={pose + ' Limy'}
      stroke="#153c2e"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <g transform={asleep ? 'rotate(-27 74 76)' : party ? 'rotate(13 74 76)' : 'rotate(-6 74 76)'}>
        <path
          d={
            asleep
              ? 'M54 111L38 118M86 112L104 126'
              : party
                ? 'M56 109L33 121M87 110L101 126'
                : 'M58 105V124M88 105V124'
          }
          stroke="#a4d61d"
          strokeWidth="9"
        />
        <path
          fill="#fffdf8"
          d={
            party
              ? 'M38 116q-17-3-17 12h24l2-12zM99 121q21 2 17 12H95v-10z'
              : 'M64 120q-23-2-23 12h24zM84 121l-1 11h25q0-14-24-11Z'
          }
        />
        <path
          d={
            party
              ? 'M45 80Q7 86 12 52M106 80Q134 84 136 50'
              : asleep
                ? 'M34 81Q19 78 18 57M108 76Q124 91 111 99'
                : 'M40 74Q18 71 15 94M104 71Q133 84 132 53'
          }
          stroke="#96cf1d"
          strokeWidth="11"
        />
        <path fill="#ADEC30" d="M75 18C44 18 22 42 24 75S54 116 76 116s50-12 49-45S102 18 75 18Z" />
        <path d="M74 19Q62 3 46 9Q54 28 74 19ZM74 19Q78 4 102 6Q98 25 74 19Z" fill="#38c87a" />
        {asleep ? (
          <path d="M46 65q8 13 16 0m24 0q8 13 16 0M72 80q-4 7 4 7q6 0 2-7Z" strokeWidth="4" />
        ) : (
          <>
            <path
              fill="#ff7139"
              d="M29 50q23-6 40 1l4 3 6-3q18-6 42 0l-5 20q-2 10-16 10q-20 0-20-20l-11-1q-1 24-20 21-13 0-16-12Z"
            />
            <path fill="#4d2821" d="M36 54h26q-1 23-14 21-11-1-12-21ZM86 54h27q-1 23-14 21-12-1-13-21Z" />
            <path stroke="#fffdf8" d="M42 61l4-4m49 5 5-5" />
            <path
              fill="#ff7139"
              d={late ? 'M70 90c-3 11 13 11 9 0s-6-6-9 0Z' : 'M59 86q14 4 30 0-17 29-30 0Z'}
            />
          </>
        )}
        {pose === 'Packed' && (
          <g transform="translate(110 84)">
            <path d="M10 0v-9h10V0" />
            <rect width="30" height="40" rx="6" fill="#83dcf5" />
            <path d="M8 9h13v9H8Z" fill="#ffe580" />
          </g>
        )}
        {pose === 'Lemonade' && (
          <g transform="translate(105 72) rotate(10)">
            <path d="M0 0h33l-5 38H6Z" fill="#ffe580" />
            <path d="M12 12l7-30h16" stroke="#ff7139" />
            <circle cx="31" r="10" fill="#fffdf8" />
            <circle cx="31" r="6" fill="#ff7139" stroke="none" />
          </g>
        )}
        {late && (
          <g transform="translate(116 94)">
            <circle r="19" fill="#fffdf8" />
            <path d="M0-11V0l10 7" />
            <path d="M-22-3H-33M-25 5h-18" />
          </g>
        )}
        {party && (
          <path d="M35 12L17 25M120 41l6-16M11 28l6 8m121-16 4 9" stroke="#ff7139" strokeWidth="5" />
        )}
      </g>
      <text
        fill="#153c2e"
        stroke="#fffdf8"
        strokeWidth="5"
        paintOrder="stroke"
        textAnchor="middle"
        fontFamily="var(--display)"
        fontWeight="800"
        fontSize="25"
        x="75"
        y="137"
      >
        {labels[pose]}
      </text>
    </svg>
  )
}

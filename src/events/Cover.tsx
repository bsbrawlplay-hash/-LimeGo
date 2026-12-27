import type { Cover } from './domain'

// A three-colour series of hand-drawn travel prints, chosen by the host.
export function Postcard({ image }: { image: Cover }) {
  return (
    <svg viewBox="0 0 410 240" className="ev-postcard" aria-hidden="true" fill="none">
      {image === 'Coast' ? (
        <>
          <circle cx="245" cy="94" r="69" fill="#FFE580" />
          <path d="M59 80c9-14 22-18 34-15 9-22 53-27 59 3 18-1 27 5 30 12Z" fill="#FFFDF8" />
          <path fill="#36BD93" d="M-7 176Q93 128 172 158L265 118L410 63V240H0" />
          <path fill="#188696" d="M-50 187Q105 152 277 169L410 123V240H0" />
          <path fill="#FFFDF8" d="M116 146l37-61v61ZM159 100l31 46h-31Z" />
          <path d="M113 150h80l-9 8h-58Z" fill="#FF7139" />
          <path stroke="#FFFDF8" strokeWidth="3" strokeLinecap="round" d="M59 196h26m24-20h37m120-3h35" />
          <path fill="#FFCF82" d="M84 240Q171 187 297 202Q369 197 410 160v80Z" />
          <path stroke="#153C2E" strokeWidth="8" d="M228 228Q254 161 239 121" />
          <path
            fill="#153C2E"
            d="M240 122q-15-46-70-20l32 8-5-9 13 11Zm0 0q61 1 45 54l-17-30 2-8-8 4Zm0 0q-56-6-56 47l14-14v-13l6 6Zm0 0q36-53 63-10l-18-2-13 6-4-3ZM240 122q36-49-12-71v25l8 8-6 4Z"
          />
          <g stroke="#153C2E" strokeWidth="3" strokeLinecap="round">
            <path d="M125 23q10-2 14 7 5-9 15-9M165 46q8-1 11 5 4-7 11-7" />
          </g>
          <g transform="translate(332 152) rotate(15)">
            <path d="M0 2v61" stroke="#FFFDF8" strokeWidth="5" />
            <path d="M-70 6A75 58 0 0 1 70 6Z" fill="#FF6836" />
            <path d="M-46 6Q-39-29 0-31Q-21-26-19 6Zm91 0Q40-29 0-31Q20-25 19 6Z" fill="#FFFDF8" />
          </g>
        </>
      ) : image === 'Camp' ? (
        <>
          <circle cx="118" cy="95" r="64" fill="#FF7139" />
          <path fill="#61B88C" d="M0 240 171 35 305 174 410 90V240Z" />
          <path d="M122 94l49-59 58 60-49-24-6 17-11-16Z" fill="#fffdf8" />
          <path fill="#187560" d="M410 240 290 82 120 240Z" />
          <path fill="#38C87A" d="M-20 226Q154 156 410 207V240H0" />
          {[100, 325, 360, 303].map((x, i) => (
            <path
              key={x}
              fill="#153C2E"
              transform={'translate(' + x + ' ' + (176 - 22 * i) + ') scale(' + (0.66 + i * 0.22) + ')'}
              d="M0-46 24 2H16L31 28H3v14h-7V28h-25l13-26h-8Z"
            />
          ))}
          <path d="M120 223l53-81 53 81Z" fill="#FF7139" />
          <path d="M173 142h58l53 81h-58Z" fill="#FFBB46" />
          <path d="M173 168l26 55h-52Z" fill="#153C2E" />
          <path d="M173 141v-30l36 13-36 8Z" fill="#FFFDF8" />
        </>
      ) : (
        <>
          <g transform="rotate(-12 216 120)">
            <circle cx="235" cy="122" r="114" fill="#FF7139" />
            <circle cx="235" cy="122" r="100" fill="#FFFDF8" />
            <circle cx="235" cy="122" r="81" fill="#ffc75c" />
            <circle cx="235" cy="122" r="70" fill="#FF7139" />
            <circle cx="235" cy="122" r="65" fill="#FFE580" />
            {[
              [212, 87],
              [201, 143],
              [259, 164],
              [263, 106],
              [233, 128],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="15" fill="#D64921" />
            ))}
            <path
              d="M200 116q-23-33-21-2t21 2m53-44q-40-12-22 5t22-5m37 72q-24-24-23-5t23 5m-76 29q7-24 11-13t-11 13"
              fill="#187560"
            />
          </g>
          <path
            d="M92 61V99M103 60v39m11-39v39m-22 1q12 11 22 0M103 106v91M365 60q-20 12-14 70h14v67Z"
            stroke="#153C2E"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  )
}

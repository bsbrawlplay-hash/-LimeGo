export const friendNames = ['Maya', 'Leo', 'Jules', 'Sam', 'Dani', 'Alex', 'Inès', 'Rafa'] as const

const ink = '#17262B'
const milk = '#FFF9E6'

function Daisy({ x, y, color = milk }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-12)`}>
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <ellipse key={angle} rx="4" ry="6.5" cy="-6" fill={color} transform={`rotate(${angle})`} />
      ))}
      <circle r="4.8" fill="#FFAE1B" />
    </g>
  )
}

function Bust({ skin, shade, top, trim }: { skin: string; shade: string; top: string; trim: string }) {
  return (
    <>
      <path fill={top} d="M3 127Q6 96 44 91H75Q108 93 118 127Z" />
      <path fill={trim} d="M34 94Q56 85 84 93C82 116 39 115 34 94Z" />
      <path fill={skin} d="M44 75L43 94C45 106 73 106 75 93L72 69Z" />
      <path fill={shade} d="M43 93L44 72L73 74L74 86Q62 95 43 93Z" />
    </>
  )
}

function Smile() {
  return (
    <>
      <path fill={ink} d="M52 72Q63 76 77 68C76 85 58 87 52 72Z" />
      <path fill={milk} d="M54 73Q63 76 75 70L74 73Q64 79 56 76Z" />
      <path fill="#FA766D" d="M60 81Q63 77 70 79Q65 83 60 81Z" />
    </>
  )
}

function Shades({ frame }: { frame: string }) {
  return (
    <g transform="rotate(-4 60 54)">
      <path d="M31 52L42 54M61 54Q66 50 72 53" fill="none" stroke={frame} strokeWidth="5" />
      <path
        fill={ink}
        stroke={frame}
        strokeWidth="4.3"
        d="M36 47Q47 44 62 48C66 69 37 71 36 47ZM70 48Q81 45 94 47C92 68 68 69 70 48Z"
      />
      <path d="M43 55L47 51M50 56L55 51M76 55L80 51" stroke="#6F9494" strokeWidth="2.6" />
    </g>
  )
}

const portraits = [
  // Maya
  <>
    <path
      fill={ink}
      d="M21 98C7 97 4 85 9 76C-1 70 2 52 10 50C5 38 12 24 24 24C22 13 36 5 46 9C52-5 73-1 77 9C88 2 103 15 99 26C112 26 117 43 109 50C122 57 118 77 109 78C115 93 96 102 85 96L63 89Z"
    />
    <path
      fill="#2B3941"
      d="M15 38Q18 26 30 29Q25 13 48 14Q37 18 39 30Q27 27 15 38M67 13Q72 9 78 17Q89 8 95 23Q83 16 79 24Q76 14 67 13"
    />
    <Bust skin="#B95D37" shade="#7F3523" top="#FF6936" trim="#FFE595" />
    <path stroke="#FFCB47" strokeWidth="4" d="M24 106L30 120M94 104L90 120" />
    <g transform="rotate(-5 60 60)">
      <path
        fill="#C86A43"
        d="M33 52Q29 28 62 28Q95 26 91 57C91 74 80 91 64 91Q44 91 35 69C19 71 19 46 33 52Z"
      />
      <path
        fill={ink}
        d="M23 48Q27 19 58 21Q97 15 98 46Q85 49 81 33Q76 44 63 36Q59 48 46 43Q46 58 34 58Q32 53 23 48Z"
      />
      <path d="M65 57L70 64L64 65" fill="none" stroke="#71351F" strokeWidth="2.8" />
      <Shades frame="#FF7936" />
      <Smile />
      <ellipse cx="32" cy="75" rx="6" ry="10" stroke="#FFDF66" strokeWidth="3.8" fill="none" />
      <Daisy x={29} y={34} />
    </g>
  </>,
  // Leo
  <>
    <Bust skin="#EC9663" shade="#BA603A" top={milk} trim="#118361" />
    <path fill="none" stroke="#18A17C" strokeWidth="7" d="M6 109H113M19 121H108" />
    <g transform="translate(120 0) scale(-1 1) rotate(-6 60 60)">
      <path fill={ink} d="M23 71Q8 65 20 56Q8 42 25 29Q53 16 80 27Q93 30 90 55L45 84Q29 87 23 71Z" />
      <path fill="#FFA976" d="M32 54L33 36Q55 25 86 33L90 55Q97 82 72 90Q52 96 34 72C16 73 14 48 32 54Z" />
      <path fill={ink} d="M30 59Q26 51 21 54L21 36L55 30Q51 42 40 42Q40 57 30 59Z" />
      <path stroke={ink} fill="none" strokeWidth="4.2" d="M45 49Q51 45 57 47M74 47Q81 44 85 47" />
      <path stroke={ink} strokeWidth="5.4" d="M54 55V59M80 55V59" />
      <path fill="none" stroke="#B55137" strokeWidth="2.7" d="M66 56L71 65L66 66M25 60L29 64" />
      <Smile />
      <path fill="#008E62" d="M16 45C8 12 34 3 51 4Q82 4 89 28Q47 47 16 45Z" />
      <path fill="#03634F" d="M17 44Q27 29 65 27Q42 36 17 44M48 7Q30 13 32 34Q34 16 48 7Z" />
      <path fill="#08634A" d="M17 44Q42 28 81 27C115 27 109 41 83 40Q49 38 17 44Z" />
      <path fill="#27BE7D" d="M17 44Q39 26 85 26Q101 26 102 32Q64 29 17 44Z" />
      <path fill="#D7FC62" d="M66 10L46 15L48 20L60 17L61 20L51 22L53 26L62 24L63 28L70 26Z" />
      <circle cx="29" cy="70" r="2.8" fill={milk} />
    </g>
  </>,
  // Jules
  <>
    <ellipse cx="76" cy="19" rx="25" ry="21" fill="#DC4D24" />
    <path fill="#FF853D" d="M55 15C64-6 92 0 92 13Q79 0 55 15Z" />
    <path fill="#C54523" d="M28 80C6 39 28 14 58 14Q100 15 95 64Q90 86 72 82Z" />
    <Bust skin="#FFB891" shade="#E47A52" top="#3371D9" trim="#FFF8DB" />
    <g transform="rotate(6 60 60)">
      <path fill="#FFC8A9" d="M31 50Q33 23 67 27Q88 28 91 60Q92 88 68 91Q43 91 34 71C18 72 16 46 31 50Z" />
      <path fill="#FA6129" d="M19 47Q26 11 60 14Q96 14 97 54Q79 48 72 32Q60 51 33 50L34 62Q30 52 19 47Z" />
      <path d="M31 43Q47 37 56 26Q38 30 31 43" fill="#FF9E54" />
      <path d="M46 53Q51 48 59 51M74 50Q80 46 85 50" stroke="#AF421E" strokeWidth="3.2" fill="none" />
      <path d="M47 61Q53 54 59 60M76 59Q82 53 86 59" stroke={ink} strokeWidth="3.5" fill="none" />
      <path d="M48 60L45 57M85 57L88 54" stroke={ink} strokeWidth="2" />
      <path d="M66 59L69 65L65 66M27 56L31 62" stroke="#DA754F" strokeWidth="2.6" fill="none" />
      <path
        fill="#FF8B73"
        d="M56 68C56 75 39 75 39 68C39 61 56 61 56 68M80 67C80 63 89 61 91 64L90 71Q79 73 80 67Z"
      />
      <path stroke="#B85532" strokeWidth="2.3" d="M44 67h.1M48 69h.1M52 66h.1M83 67h.1M87 65h.1" />
      <Smile />
      <Daisy x={31} y={29} color="#FFEE7F" />
      <circle cx="32" cy="69" r="4.5" fill={milk} />
    </g>
  </>,
  // Sam
  <>
    <Bust skin="#84422C" shade="#56291F" top="#407BCF" trim="#133C57" />
    <path d="M23 100L28 119M94 100L89 119" stroke="#A4EAFF" strokeWidth="4.5" />
    <g transform="translate(120 0) scale(-1 1) rotate(5 60 60)">
      <path
        fill="#93492F"
        d="M25 54Q19 16 54 14Q90 9 90 43V59Q93 87 72 91Q45 94 31 71C13 74 11 48 25 54Z"
      />
      <path fill="#442A26" d="M17 38L23 53L31 57Q37 57 38 46L44 44L47 34L89 38L89 24L20 22Z" />
      <path
        fill={ink}
        d="M16 39Q5 34 12 24Q7 13 19 12Q23 0 35 5Q41-4 51 2Q62-4 70 2Q86-2 88 11Q102 14 95 25Q99 35 89 36L45 34L42 43Q31 47 29 39Z"
      />
      <path fill="#694132" d="M22 43L39 37L23 48Z" />
      <path stroke={ink} strokeWidth="4.8" d="M43 47Q50 43 57 46M73 46Q80 43 86 46" fill="none" />
      <path stroke={ink} strokeWidth="5.3" d="M53 54V57M80 54V57" />
      <path stroke="#532820" strokeWidth="3" d="M65 55L70 62L63 64M23 60L27 64" fill="none" />
      <path fill={ink} d="M50 71Q60 64 65 68Q71 64 79 69Q63 70 50 71Z" />
      <path fill={milk} d="M53 74Q66 76 78 71C76 81 61 86 53 74Z" />
      <circle cx="28" cy="70" r="3.6" fill="#FFD561" />
    </g>
  </>,
  // Dani
  <>
    <path fill={ink} d="M16 50C14-7 101-11 100 48L107 87Q65 112 11 87Z" />
    <Bust skin="#E29063" shade="#B65B44" top="#A2E24C" trim="#FFE66D" />
    <path fill="none" stroke="#FF9225" strokeWidth="9" d="M16 66Q7 8 60 8Q104 7 102 59" />
    <rect x="87" y="40" width="22" height="36" rx="10" fill="#DE481F" />
    <path fill="#FFB482" d="M30 34H91V62Q91 91 65 91Q33 89 30 58Z" />
    <path fill={ink} d="M22 54Q25 13 60 14Q92 14 96 45H78L75 30L72 45L42 46L39 75Q30 70 22 54Z" />
    <path d="M48 54Q52 50 59 54M74 54Q80 49 85 53" stroke={ink} strokeWidth="3" fill="none" />
    <path d="M49 60L54 61M79 60L84 59" stroke={ink} strokeWidth="4.8" />
    <path d="M67 59L70 66L65 66" stroke="#CD603D" strokeWidth="2.8" fill="none" />
    <path fill="#D14435" d="M55 73Q63 76 76 71Q66 87 55 73Z" />
    <rect x="11" y="40" width="26" height="39" rx="12" fill="#ED441E" />
    <rect x="9" y="42" width="20" height="35" rx="10" fill="#FF772F" />
    <path d="M20 49L14 61H19L17 70L25 56H20Z" fill="#FFEB75" />
  </>,
  // Alex
  <>
    <Bust skin="#FFB888" shade="#DC7F51" top="#00836B" trim="#FFD158" />
    <g transform="translate(120 0) scale(-1 1) rotate(-4 60 60)">
      <path fill="#FFB032" d="M24 81Q3 74 15 57Q0 36 24 26Q52 3 89 33L77 73Z" />
      <path fill="#FFC18F" d="M32 51Q24 28 60 28Q95 19 91 64Q91 85 71 92Q47 93 32 70C18 73 15 49 32 51Z" />
      <path
        fill="#FFD553"
        d="M16 53C4 53 3 32 16 29Q6 15 30 14Q38-2 55 6Q71-7 84 9Q104 9 103 28Q110 46 90 44Q73 42 73 31Q68 44 53 41Q41 49 38 41L32 59Q26 47 16 53Z"
      />
      <path
        fill="#FFF39A"
        d="M23 32Q19 19 36 20Q42 9 58 14Q42 14 40 26Q28 22 23 32M69 13Q87 14 85 28Q79 18 69 13"
      />
      <Shades frame="#428BEB" />
      <path stroke="#CC663C" strokeWidth="3" d="M65 58L70 65L65 66M25 58L28 62" fill="none" />
      <Smile />
    </g>
  </>,
  // Inès
  <>
    <path fill="#582E22" d="M8 99Q18 84 16 48Q14 6 61 6Q100 8 99 49Q98 81 112 95Q78 104 8 99Z" />
    <Bust skin="#D77C52" shade="#B95039" top="#DC4935" trim="#F9CB6C" />
    <path fill="#EB8756" d="M34 53Q40 24 63 29Q94 23 92 56Q93 91 64 91Q45 90 34 70C18 70 16 46 34 53Z" />
    <path fill="#582E22" d="M22 45Q28 10 64 16Q93 9 94 47Q81 44 74 30Q61 47 39 48L35 58Z" />
    <path stroke="#FFEDA4" strokeWidth="8" fill="none" d="M21 46Q25 12 59 13Q89 14 95 40" />
    <path fill="#FFE479" d="M35 24Q9 24 11 7Q24 0 34 19Q27-4 41-6Q48 12 35 24Z" />
    <path
      stroke="#542A1E"
      strokeWidth="3.4"
      fill="none"
      d="M44 53Q50 48 58 51M75 51Q81 47 86 51M45 59L51 60M81 59L85 57"
    />
    <path stroke={ink} strokeWidth="5.2" d="M53 59V62M80 58V61" />
    <path d="M66 59L70 65L65 66" fill="none" stroke="#B04A2D" strokeWidth="2.6" />
    <path fill="#BC3028" d="M53 73Q60 74 65 72Q69 73 77 70Q69 88 53 73Z" />
    <path fill={milk} d="M57 74Q63 76 74 72Q66 79 57 74Z" />
    <path fill="#FF6449" d="M31 72C24 65 17 77 31 83C44 76 37 65 31 72Z" />
  </>,
  // Rafa
  <>
    <Bust skin="#C26543" shade="#8B3E29" top="#4985E2" trim="#193644" />
    <g transform="translate(120 0) scale(-1 1)">
      <path
        fill={ink}
        d="M18 75Q4 73 12 60Q-1 45 14 36Q9 16 30 17Q38 1 52 10Q66 1 84 14Q105 14 95 41L49 85Q39 91 18 75Z"
      />
      <path fill="#D97A4F" d="M31 51Q39 26 63 30L86 31Q105 88 68 92Q44 91 32 70C17 73 15 49 31 51Z" />
      <path
        fill={ink}
        d="M22 43L31 18Q53 2 74 12Q89 3 101 12Q102 31 86 34Q73 44 60 34Q46 45 37 38L33 60Z"
      />
      <path
        fill="#364047"
        d="M15 41Q15 28 30 28Q38 14 52 19Q41 19 35 34Q21 32 15 41M62 18Q74 27 94 14Q79 35 62 18"
      />
      <Shades frame="#A3EA62" />
      <path d="M65 57L70 64L65 65" stroke="#8D3D29" strokeWidth="3" fill="none" />
      <path fill={ink} d="M46 75Q53 64 65 68Q77 63 83 72L67 71Z" />
      <path fill={milk} d="M55 76L77 73Q69 85 55 76Z" />
      <path stroke="#FFCF52" fill="none" strokeWidth="3.7" d="M26 68Q22 77 31 77Q36 77 35 71" />
    </g>
  </>,
]

const backdrops = ['#FFE072', '#8FDFFA', '#FFB4B8', '#FF8B52', '#7EE4CD', '#FFA874', '#B9D7FF', '#FFE597']

export function Avatar({
  index,
  size = 42,
  className,
}: {
  index: number
  size?: number
  className?: string
}) {
  const person = Math.abs(index) % portraits.length
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      style={{ borderRadius: '50%', flexShrink: 0, overflow: 'hidden' }}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path fill={backdrops[person]} d="M0 0H120V120H0Z" />
      {portraits[person]}
    </svg>
  )
}

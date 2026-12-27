import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Control } from '../scene/Studio'

const Studio = lazy(() => import('../scene/Studio'))
let supports3D: boolean | undefined
function webgl() {
  if (supports3D === undefined) {
    try {
      const gl = window.WebGL2RenderingContext && document.createElement('canvas').getContext('webgl2')
      supports3D = !!gl
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      supports3D = false
    }
  }
  return supports3D
}

class CatchCanvas extends Component<{ children: ReactNode; onFailure: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFailure()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function useMotion() {
  const [media] = useState(() => matchMedia('(prefers-reduced-motion: reduce)'))
  const [ok, set] = useState(!media.matches)
  useEffect(() => {
    const change = () => set(!media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [media])
  return ok
}

export function Artwork({ travel = false }: { travel?: boolean }) {
  const stage = useRef<HTMLDivElement>(null!)
  const move = useRef<HTMLDivElement>(null!)
  const [controls] = useState<Control>({ x: 0, y: 0, scroll: 0, bounce: 0 })
  const motion = useMotion()
  const [loaded, setReady] = useState(false)
  const ready = loaded && motion
  const onReady = useCallback(() => setReady(true), [])
  const [active, setActive] = useState(!travel)
  const [load, setLoad] = useState(!travel)
  const [failed, setFailed] = useState(false)
  const [waving, setWaving] = useState(false)
  const enable = motion && webgl()

  useEffect(() => {
    const target = stage.current
    let visible = !travel
    const update = () => setActive(visible && !document.hidden && !document.querySelector('dialog[open]'))
    const observe = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting
        if (visible) setLoad(true)
        update()
      },
      { rootMargin: travel ? '240px' : '70px 0px 160px' },
    )
    observe.observe(target)
    const dialogs = new MutationObserver(update)
    dialogs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    })
    document.addEventListener('visibilitychange', update)
    const fail = () => setFailed(true)
    target.addEventListener('webglcontextlost', fail, true)
    return () => {
      observe.disconnect()
      dialogs.disconnect()
      document.removeEventListener('visibilitychange', update)
      target.removeEventListener('webglcontextlost', fail, true)
    }
  }, [travel])

  useEffect(() => {
    if (!motion || !active || failed || !enable) return
    function point({ clientX, clientY, pointerType }: PointerEvent) {
      if (pointerType === 'touch') return
      const box = stage.current.getBoundingClientRect()
      controls.x = Math.max(-1, Math.min(1, (clientX - box.left - box.width * 0.47) / (box.width * 0.54)))
      controls.y = Math.max(-1, Math.min(1, (box.top + box.height * 0.41 - clientY) / (box.height * 0.48)))
    }
    window.addEventListener('pointermove', point, { passive: true })
    return () => window.removeEventListener('pointermove', point)
  }, [controls, active, motion, enable, failed])

  useEffect(() => {
    if (!motion) {
      setReady(false)
      return
    }
    if (travel || !ready || failed) return
    const target = document.getElementById('calendar-demo')!
    const moving = move.current
    const hero = document.getElementById('home')!
    const clamp = (p: number) => Math.min(1, Math.max(0, p))
    const ease = (p: number) => p * p * (3 - 2 * p)
    // Move the actual WebGL calendar to the DOM grid, then hand off interaction.
    function update() {
      if (
        move.current.style.opacity === '0' &&
        window.scrollY > hero.offsetHeight * 1.2 &&
        innerWidth > 920
      )
        return
      const from = stage.current.getBoundingClientRect()
      const dest = target.getBoundingClientRect()
      const start = hero.offsetHeight * 0.16
      const length = dest.top + dest.height * 0.5 + window.scrollY - innerHeight * 0.51 - start
      const p = innerWidth > 920 && length > 0 ? clamp((window.scrollY - start) / Math.max(1, length)) : 0
      const fade = ease(clamp((p - 0.696) / 0.136))
      const d = ease(clamp(p / 0.813))
      controls.scroll = ease(clamp(p / 0.876))
      moving.style.transform =
        'translate3d(' +
        d * (dest.left + dest.width * 0.5 - from.left - from.width * 0.5) +
        'px,' +
        d * (dest.top + dest.height * 0.5 - from.top - from.height * 0.5) +
        'px,0)'
      moving.style.opacity = String(1 - ease(clamp((p - 0.684) / 0.118)))
      target.style.setProperty('--reveal-grid', String(innerWidth <= 920 ? 1 : fade))
      target.style.pointerEvents = innerWidth <= 920 || fade > 0.9 ? '' : 'none'
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      moving.removeAttribute('style')
      target.removeAttribute('style')
      controls.scroll = 0
    }
  }, [travel, ready, failed, motion, controls])

  useEffect(() => {
    if (!waving) return
    const timer = setTimeout(() => setWaving(false), 1550)
    return () => clearTimeout(timer)
  }, [waving])

  function play() {
    if (motion) controls.bounce = 1
    setWaving(true)
  }

  return (
    <div ref={stage} className={'art-stage' + (travel ? ' travel-stage' : '')}>
      <div ref={move} className="moving-art" aria-hidden="true">
        <img
          className="poster"
          alt=""
          src={travel ? '/art/travel.webp' : '/art/limy.webp'}
          loading={travel ? 'lazy' : 'eager'}
          style={{ opacity: ready && !failed ? 0 : 1 }}
        />
        {motion && load && enable && !failed && (
          <CatchCanvas onFailure={() => setFailed(true)}>
            <Suspense fallback={null}>
              <Studio {...{ travel, controls, active, motion, onReady }} />
            </Suspense>
          </CatchCanvas>
        )}
      </div>
      <button
        type="button"
        className="play-with-limy"
        onClick={play}
        aria-label={
          travel
            ? 'Say goodbye to Limy with a suitcase'
            : 'Say hi to Limy, a lime in sunglasses floating on a pool ring'
        }
      >
        <span role="status" className={waving ? 'speech on' : 'speech'}>
          {waving ? (travel ? 'Let’s go!' : 'Hey, friend!') : ''}
        </span>
      </button>
    </div>
  )
}

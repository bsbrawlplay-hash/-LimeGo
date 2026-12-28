import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** One traveling selection per group. Re-measure after font loading or a rail resize. */
export function Glide({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const bar = ref.current!,
      rail = bar.parentElement!
    const item = rail.querySelector<HTMLElement>(
      ':scope > [aria-current=page],:scope > [aria-pressed=true]',
    )
    if (!item) {
      bar.hidden = true
      return
    }
    bar.hidden = false
    const reduce = () =>
      !!bar.closest('.no-motion') || matchMedia('(prefers-reduced-motion:reduce)').matches
    const layout = () => {
      const style = {
        x: item.offsetLeft,
        y: item.offsetTop,
        width: item.offsetWidth,
        height: item.offsetHeight,
      }
      if (!bar.style.width || reduce()) gsap.set(bar, style)
      else gsap.to(bar, { ...style, duration: 0.245, ease: 'power3.out', overwrite: true })
    }
    layout()
    const watch = new ResizeObserver(layout)
    watch.observe(rail)
    watch.observe(item)
    if (rail.scrollWidth > rail.clientWidth + 2)
      rail.scrollTo({
        left: Math.max(0, item.offsetLeft - (rail.clientWidth - item.offsetWidth) / 2),
        behavior: reduce() ? 'instant' : 'smooth',
      })
    return () => {
      watch.disconnect()
      gsap.killTweensOf(bar)
    }
  }, [value])
  return <span ref={ref} className="lg-glide" aria-hidden />
}

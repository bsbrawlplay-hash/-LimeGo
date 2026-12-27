import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

function firstVisit() {
  try {
    if (sessionStorage.getItem('freewhen:hello')) return false
    sessionStorage.setItem('freewhen:hello', 'yes')
  } catch {
    /* The introduction can also play without storage. */
  }
  return true
}

export function useChoreography() {
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const intro = firstVisit() && !location.hash
      if (intro) {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.63 } })
        tl.from('.site-header', { opacity: 0, y: -12 }, 0)
          .from('.wordmark img', { rotation: -148, scale: 0.65, ease: 'back.out(2)' }, 0.06)
          .from('.hero-kicker', { opacity: 0, y: 12 }, 0.09)
          .from('#headline .line>span', { opacity: 0, y: 34, rotation: 2, stagger: 0.072 }, 0.14)
          .from('.hero-content .art-stage', { opacity: 0, duration: 0.79 }, 0.16)
          .from('#headline .underline', { scaleX: 0, ease: 'power2.inOut', duration: 0.48 }, 0.65)
          .from('.intro,.hero-actions,.friends', { opacity: 0, y: 18, stagger: 0.065 }, 0.47)
      }
      const sections = gsap.utils.toArray<HTMLElement>('[data-reveal]')
      sections.forEach((node) => {
        gsap.from(node, {
          opacity: 0,
          y: 22,
          duration: 0.64,
          ease: 'power3.out',
          scrollTrigger: { trigger: node, start: 'top 94%', once: true },
        })
      })
      gsap.from('.air-portrait', {
        scale: 0.56,
        opacity: 0,
        rotation: 12,
        stagger: 0.092,
        duration: 0.66,
        ease: 'back.out(1.54)',
        scrollTrigger: { trigger: '#guest', start: 'top 58%', once: true },
      })
      const match = gsap.timeline({
        scrollTrigger: {
          trigger: '.match',
          start: 'top 86%',
          end: 'center 55%',
          scrub: 0.31,
          invalidateOnRefresh: true,
        },
      })
      match
        .from('.match', { backgroundColor: '#ffb795', duration: 0.6 }, 0)
        .from(
          '.crew',
          {
            x: (i) => (i - 2) * innerWidth * 0.139,
            y: (i) => (i % 2 ? 135 : -190),
            rotation: (i) => (i - 2) * 21,
            opacity: 0,
            duration: 0.7,
          },
          0,
        )
        .from('.match h2', { y: 80, opacity: 0, scale: 0.85, duration: 0.43 }, 0.28)
        .from('.match-time', { scale: 0, rotation: 15, ease: 'back.out(2.4)', duration: 0.34 }, 0.54)
        .from('.match-burst', { scale: 0.13, opacity: 0, rotation: 18, duration: 0.42 }, 0.49)
        .from(
          '.match-burst i',
          {
            rotation: (i) => (i % 2 ? 125 : -135),
            y: (i) => (i % 3 ? -30 : 28),
            stagger: 0.004,
            duration: 0.37,
          },
          0.44,
        )
        .from(
          '.match-burst img',
          { rotation: (i) => (i % 2 ? -65 : 50), scale: 0.65, duration: 0.39, ease: 'back.out(1.7)' },
          0.53,
        )
    })
    const ready = () => ScrollTrigger.refresh()
    document.fonts.addEventListener('loadingdone', ready)
    return () => {
      media.revert()
      document.fonts.removeEventListener('loadingdone', ready)
    }
  }, [])
}

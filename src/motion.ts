import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

function firstVisit() {
  try {
    if (localStorage.getItem('freewhen:hello')) return false
    localStorage.setItem('freewhen:hello', 'yes')
  } catch {
    /* The introduction can also play without storage. */
  }
  return true
}

export function useChoreography() {
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    const abort=new AbortController()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const intro = firstVisit() && !location.hash
      if (intro) {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.63 } })
        const logo=document.querySelector<HTMLElement>('.site-header .wordmark')!
        const rect=logo.getBoundingClientRect()
        tl.from(logo,{x:innerWidth/2-rect.left-rect.width*.5,y:innerHeight*.39-rect.top,scale:1.16,duration:.49,ease:'power3.inOut'},.65)
          .from('.site-header .brand-clock',{scale:.1,opacity:0,ease:'back.out(1.7)',duration:.28},0)
          .from('.site-header .lg-leaf',{rotation:-56,scale:.4,duration:.55,ease:'back.out(2)'},.06)
          .from('.site-header .wordmark b',{opacity:0,x:-11,duration:.32},.26)
          .from('.site-header nav,.header-actions,.hero-kicker',{opacity:0,duration:.38},.81)
          .from('#headline .line>span',{opacity:0,y:24,rotation:1,stagger:.059,duration:.414},.92)
          .from('.hero-content .art-stage',{opacity:0,duration:.56},.94)
          .from('#headline .underline',{scaleX:0,ease:'power2.inOut',duration:.36},1.32)
          .from('.intro,.hero-actions,.friends',{opacity:0,y:14,stagger:.04,duration:.41},1.14)
        const skip=()=>tl.progress(1)
        for (const key of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(key,skip,{once:true,passive:true,signal:abort.signal})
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
      abort.abort()
      media.revert()
      document.fonts.removeEventListener('loadingdone', ready)
    }
  }, [])
}

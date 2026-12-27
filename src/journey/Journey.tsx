import {useEffect, useRef} from 'react'
import './journey.css'
import type {makePlane} from './plane'

type Anchor=[number,number,number,number,number,number] // Scroll, x, y, heading, opacity and folding progress
const clamp=(n:number)=>Math.min(1,Math.max(n,0))
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
function interpolate(anchors:Anchor[],pos:number) {
  const index=anchors.findIndex(a=>a[0]>pos)
  if(index<=0)return null
  const a=anchors[index-1],b=anchors[index], t=clamp((pos-a[0])/(b[0]-a[0]))
  const u=t*t*(3-2*t)
  return a.map((v,i)=>blend(v,b[i],i===3||i===5?u:t))
}

export function Journey(){
  const plane=useRef<HTMLDivElement>(null!),trail=useRef<SVGPathElement>(null!)
  useEffect(()=>{
    const prefers=matchMedia('(min-width: 961px) and (prefers-reduced-motion:no-preference)')
    const root=plane.current,route=trail.current,shore=document.querySelector<SVGSVGElement>('.shore')!
    const pieces=Array.from(document.querySelectorAll<HTMLElement>('.air-portrait'))
    const guest=document.querySelector<HTMLElement>('.air-routes')!
    let timer=0,before=0,last=0,lastY=scrollY,velocity=0,closing=false
    let craft:ReturnType<typeof makePlane>|undefined,loading=false
    let stops:Anchor[]=[],focus=0,guestPos=0
    const locate=(sel:string)=>{
      const r=document.querySelector(sel)!.getBoundingClientRect()
      return scrollY+r.top+r.height*.5-innerHeight*.5
    }
    function measure(){
      const c=locate('.find-time'),f=locate('#features'),g=locate('.air-routes'),m=locate('.match')
      const r=guest.getBoundingClientRect()
      guestPos=g
      focus=(r.left+.484*r.width)/innerWidth
      // Keep the plane in the gutters and the green orbit, clear of the grid and friend labels.
      stops=[
        [0,.065,.151,.18,0,0],[c*.071,.184,.166,-.15,.94,0],[c*.16,.373,.133,.34,.9,0],
        [c*.285,.472,.275,-1.18,.87,0],[c*.48,.406,.671,-.52,1,0],
        [c*.66,.428,.577,.34,0,0],[c*.84,.463,.284,.77,0,0],[c,.462,.161,.63,.91,0],
        [c+(f-c)*.25,.487,.13,-.46,0,0],[f-innerHeight*.39,.648,.98,.63,0,0],
        [f-innerHeight*.24,.842,.899,.61,.84,0],[f,.943,.53,1.13,1,0],
        [f+innerHeight*.246,.838,.081,2.35,.94,0],[f+innerHeight*.388,.621,.008,2.84,0,0],
        [g-innerHeight*.5,.013,.586,-.35,0,0],[g-innerHeight*.365,.092,.489,.64,.98,0],
        [g-innerHeight*.222,.208,.541,-.8,1,.32],[g-innerHeight*.166,.232,.574,-.329,1,.73],
        [g-innerHeight*.084,focus-.03,.552,.62,1,1],[g,focus,.5,.74,1,1],
        [g+innerHeight*.132,focus+.084,.268,.88,1,1],[g+innerHeight*.27,.401,.238,-.67,.8,1],
        [g+innerHeight*.396,.416,.13,.53,0,1],[m-innerHeight*.19,.031,.525,.22,0,1],
        [m,.095,.351,.94,1,1],[m+innerHeight*.2,.206,-.092,1.14,0,1],
      ].sort((a,b)=>a[0]-b[0]) as Anchor[]
      update()
    }
    function update(){
      if(timer||closing)return
      timer=requestAnimationFrame(tick)
    }
    function tick(t:number){
      timer=0
      if(closing)return
      if(!prefers.matches||document.hidden||!window.WebGL2RenderingContext){
        root.hidden=true
        guest.classList.remove('has-flight')
        return
      }
      const dt=Math.min(65,t-before)||16
      before=t
      velocity=velocity*.82+Math.max(-1,Math.min(1,(scrollY-lastY)/dt))*.18
      lastY=scrollY
      shore.style.setProperty('--tide',String(1+Math.abs(velocity)*.078))
      const step=interpolate(stops,scrollY)
      const near=scrollY-guestPos
      if(!step || step[4]<=.015 || document.querySelector('dialog[open]')){
        root.hidden=true
        guest.classList.remove('has-flight')
        if(Math.abs(velocity)>.012)update()
        return
      }
      if(!craft){
        if(!loading){
          loading=true
          import('./plane').then(({makePlane})=>{
            if(!closing){const c=document.createElement('canvas');craft=makePlane(c);root.append(c);update()}
          }).catch(()=>{root.hidden=true})
        }
        return
      }
      const [,x,y,heading,alpha,fold]=step
      const paper=fold>.7
      const anchored=paper&&Math.abs(near)<innerHeight*.45
      guest.classList.toggle('has-flight',Math.abs(near)<innerHeight*.55)
      root.hidden=false
      const px=innerWidth*x,py=innerHeight*y + Math.sin(t*.0027)*3.8
      const wide=anchored?Math.min(157,innerWidth*.114):Math.min(97,innerWidth*.07)
      root.style.opacity=String(alpha)
      root.style.width=wide+'px'
      root.style.transform='translate3d('+(px-wide/2)+'px,'+(py-wide/2)+'px,0)'
      const dx=Math.cos(heading)*-127,dy=Math.sin(heading)*127
      route.setAttribute('d','M0 0 Q '+(dx*.56-dy*.38)+' '+(dy*.62+dx*.38)+' '+dx+' '+dy)
      route.style.opacity=anchored?'0':'.47'
      if(anchored)pieces.forEach((el,i)=>{
        if(near>([-.38,-.004,.175,.24][i])*innerHeight && !el.classList.contains('invited')){
          el.classList.add('invited')
        }
      })
      if(t-last>31||Math.abs(velocity)>.01){
        craft.draw(heading,velocity,fold,t)
        last=t
      }
      update()
    }
    const size=new ResizeObserver(measure)
    size.observe(document.querySelector('main')!)
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',measure)
    document.addEventListener('visibilitychange',update)
    prefers.addEventListener('change',update)
    measure()
    return ()=>{
      closing=true
      if(timer)cancelAnimationFrame(timer)
      size.disconnect()
      window.removeEventListener('scroll',update)
      window.removeEventListener('resize',measure)
      document.removeEventListener('visibilitychange',update)
      prefers.removeEventListener('change',update)
      craft?.dispose()
    }
  },[])
  return <div className="journey" ref={plane} hidden aria-hidden="true">
    <svg width="1" height="1" overflow="visible"><path ref={trail} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 9" fill="none"/></svg>

  </div>
}

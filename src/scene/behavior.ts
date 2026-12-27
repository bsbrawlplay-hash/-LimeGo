// Shared by the accessible DOM controls and the WebGL rig. Only one reaction
// owns the body at a time. Small prop motions use independent clocks.
export type Gesture = 'leaf' | 'wink' | 'kick' | 'press' | 'jump' | 'wave' | 'dance' | 'wake'
export type BubbleId = 'high' | 'left' | 'right' | 'low'
export type Target = 'star' | 'drink' | 'calendar' | BubbleId
const lengths: Record<Gesture, number> = {
  leaf: 940,
  wink: 850,
  kick: 1120,
  press: 850,
  wave: 1050,
  jump: 740,
  dance: 2100,
  wake: 1340,
}
const smooth = (x: number) => {
  x = Math.min(1, Math.max(0, x))
  return x * x * (3 - 2 * x)
}
const bump = (p: number) => Math.sin(Math.PI * p) ** 2
const spring = (p: number) => 1.75 * Math.sin(5 * Math.PI * p) * Math.exp(-6 * p) * (1 - p)
export const bubbleDelay = 3500
export const napDelay = 32000

export class LimyBehavior {
  gesture: Gesture | null = null
  private queued: Gesture | null = null
  private started = 0
  private lastActive = performance.now()
  private burstStart = 0
  private taps = 0
  private bubbles = 0
  private lastPop = 0
  private lastDance = -Infinity
  private clickAt = -Infinity
  private lastJump = -Infinity
  private clock = this.lastActive
  hover: Target | null = null
  pointerU = -1
  pointerV = -1
  popAt = { high: -Infinity, left: -Infinity, right: -Infinity, low: -Infinity }
  flipAt = -Infinity
  starAt = -Infinity
  drinkAt = -Infinity
  progress = 0
  sleep = 0
  wink = 0
  lift = 0
  wave = 0
  leaf = 0
  dance = 0
  step = 0
  kick = 0
  press = 0
  jumping = false
  gaze = 0
  page = 0
  pageHover = 0
  drinkHover = 0
  starHover = 0

  attend(now = performance.now()) {
    if (now - this.lastActive > napDelay + 550 && this.sleep > 0.1) this.request('wake', now)
    this.lastActive = now
  }

  leave() {
    this.pointerU = this.pointerV = -1
    this.hover = null
  }

  private request(key: Gesture, now: number) {
    if (this.gesture && now - this.started < lengths[this.gesture]) {
      if (this.gesture !== 'dance' && this.queued !== 'dance') this.queued = key
    } else {
      this.gesture = key
      this.queued = null
      this.started = now
    }
  }

  celebrate(now = performance.now()) {
    if (now - this.lastDance < 5100) return
    this.lastDance = now
    this.request('dance', now)
  }

  react(key?: Gesture, now = performance.now()) {
    this.attend(now)
    if (now - this.burstStart > 4600) {
      this.burstStart = now
      this.taps = 0
    }
    if (now - this.clickAt < 105) return
    this.clickAt = now
    if (++this.taps >= 5 && now - this.lastDance > 12000) {
      this.taps = 0
      this.celebrate(now)
      return
    }
    const choices: Gesture[] = ['jump', 'wave', 'wink']
    this.request(key ?? choices[Math.floor(Math.random() * choices.length)], now)
  }

  pop(id: BubbleId, now = performance.now()) {
    this.attend(now)
    if (now - this.popAt[id] < bubbleDelay) return false
    this.popAt[id] = now
    if (now - this.lastPop > 3100) this.bubbles = 0
    this.lastPop = now
    if (++this.bubbles === 3) {
      this.bubbles = 0
      this.celebrate(now)
    }
    return true
  }

  bubbleSize(id: BubbleId) {
    const t = this.clock - this.popAt[id]
    if (t < 100) return 1 - smooth(t / 100)
    const p = (t - bubbleDelay) / 390
    return p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2
  }

  // Monotonic times let offscreen scenes resume without replaying stale actions.
  sample(dt: number, now = performance.now()) {
    this.clock = now
    if (this.gesture && now - this.started >= lengths[this.gesture]) {
      const next = this.queued
      const expired = now - this.started > lengths[this.gesture] + 600
      this.queued = this.gesture = null
      if (next && !expired) this.request(next, now)
    }
    const action = this.gesture
    const p = (this.progress = action
      ? Math.min(1, Math.max(0, (now - this.started) / lengths[action]))
      : 0)
    const idle = now - this.lastActive
    this.sleep += (smooth((idle - napDelay) / 2600) - this.sleep) * (1 - Math.exp(-dt * 8))
    this.gaze = this.pointerU >= 0 ? 1 - smooth((idle - 1800) / 1850) : 0
    this.jumping = action === 'jump' && p < 0.35 && this.lastJump !== this.started
    if (this.jumping) this.lastJump = this.started
    this.wink = action === 'wink' ? smooth((p - 0.17) / 0.14) * (1 - smooth((p - 0.51) / 0.14)) : 0
    this.lift = action === 'wink' ? smooth(p / 0.28) * (1 - smooth((p - 0.55) / 0.43)) : 0
    this.leaf = action === 'leaf' ? spring(p) : 0
    this.kick = action === 'kick' ? Math.sin(p * Math.PI * 5) * Math.sin(p * Math.PI) : 0
    this.press = action === 'press' ? spring(p) : 0
    this.wave =
      action === 'wave' || action === 'wake' ? Math.sin(6 * Math.PI * p) * Math.sin(Math.PI * p) : 0
    this.dance = action === 'dance' ? Math.sin(8 * Math.PI * p) * bump(p) : 0
    this.step = action === 'dance' ? Math.abs(Math.sin(8 * Math.PI * p)) * Math.sin(Math.PI * p) : 0
    const ease = 1 - Math.exp(-dt * 12)
    this.pageHover += ((this.hover === 'calendar' ? 1 : 0) - this.pageHover) * ease
    this.drinkHover += ((this.hover === 'drink' ? 1 : 0) - this.drinkHover) * ease
    this.starHover += ((this.hover === 'star' ? 1 : 0) - this.starHover) * ease
    const flip = (now - this.flipAt) / 490
    this.page = flip < 1 ? smooth(flip) : 0
  }
}

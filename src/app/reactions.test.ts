import { test } from 'node:test'
import { equal } from 'node:assert/strict'
import { demoWorkspace } from '../data/model.ts'
import { createEvent } from '../events/domain.ts'
import { reaction } from './reactions.ts'

test('Reactions honor visibility, personal settings and fresh status changes', () => {
  const old = demoWorkspace(['Maya', 'Leo', 'Jules', 'Sam', 'Dani'], 'UTC')
  const next = structuredClone(old)
  const [me, , , friend] = next.profiles
  friend.free = { activity: 'Walk', until: 200 }
  equal(reaction(old, next, me.id, 100)?.pose, 'Happy')
  equal(reaction(old, next, me.id, 200), undefined)
  friend.privacy.now = 'Only me'
  equal(reaction(old, next, me.id, 100), undefined)
  me.vibes++
  equal(reaction(old, next, me.id, 100)?.pose, 'Dance')
  me.privacy.companion = false
  equal(reaction(old, next, me.id, 100), undefined)
})
test('Only a Going participant receives a completion reaction', () => {
  const old = demoWorkspace(['Maya', 'Leo', 'Jules', 'Sam', 'Dani'], 'UTC')
  const [host, guest] = old.profiles
  old.events.push(
    createEvent({ owner: host, title: 'Walk', participants: [guest], start: 42, duration: 30 }),
  )
  const next = structuredClone(old)
  next.events[0].status = 'completed'
  equal(reaction(old, next, host.id, 100)?.pose, 'Celebrate')
  equal(reaction(old, next, guest.id, 100), undefined)
})

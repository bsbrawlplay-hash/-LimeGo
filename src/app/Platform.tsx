import { at, routePath } from '../paths'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import {
  HouseIcon,
  CalendarDotsIcon,
  CompassIcon,
  UsersIcon,
  EnvelopeSimpleIcon,
  SparkleIcon,
  SidebarSimpleIcon,
  DotsThreeIcon,
  PlusIcon,
  ListIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Glide } from '../components/Glide'
import { Avatar } from '../components/Avatar'
import { Brand } from '../components/Brand'
import { localAdapter, type Adapter, type Mode } from '../data/local'
import { block, friendsOf, type Workspace } from '../data/model'
import { activities } from '../discovery/catalog'
import { canAccess, unreadCount } from '../events/domain'
import { go, chooseMode, Hub, useApp, type AppState, type PlanSeed } from './context'
import { Button, Modal, Panel, Route, Empty } from './ui'
import { Setup, ProfilePage, Settings } from './Profile'
import { Companion } from './Companion'
import { Dashboard } from './Dashboard'
import { Friends, Circles, SecretPlans, DropIns } from './Social'
import { Plans, CreatePlan } from './Plans'
import { CalendarPage } from '../time/Calendar'
import { Room, Rooms } from '../rooms/Rooms'
import { Ideas, collect } from './Ideas'
import { AccountAccess, cloudReady } from './access'
import './platform.css'
import './limego.css'
const Messages = lazy(() => import('./Messages'))
const GuestAccess = lazy(() => import('../rooms/GuestAccess').then((m) => ({ default: m.GuestAccess })))
const EventPage = lazy(() => import('../events/EventPage').then((m) => ({ default: m.EventPage })))
const Passport = lazy(() => import('../memories/index').then((m) => ({ default: m.Passport })))
const BucketPage = lazy(() => import('../memories/index').then((m) => ({ default: m.BucketPage })))
const Rewards = lazy(() => import('../memories/Passport').then((m) => ({ default: m.Rewards })))
const routes = [
  ['/app', 'Home', HouseIcon],
  ['/app/plans', 'Plans', CalendarDotsIcon],
  ['/app/discover', 'Discover', CompassIcon],
  ['/app/friends', 'Friends', UsersIcon],
  ['/app/inbox', 'Inbox', EnvelopeSimpleIcon],
  ['/app/bucket-list', 'My Space', SparkleIcon],
] as const
const tabs: Record<string, string[][]> = {
  '/app/plans': [
    ['plans', 'My plans'],
    ['calendar', 'Availability'],
    ['rooms', 'Quick rooms'],
  ],
  '/app/discover': [
    ['discover', 'Library'],
    ['vibe-match', 'Vibe Match'],
    ['roulette', 'Roulette'],
    ['ask-limy', 'Ask Limy'],
  ],
  '/app/friends': [
    ['friends', 'Friends'],
    ['circles', 'Circles'],
    ['secret-plans', 'Secret Plans'],
    ['drop-in', 'Drop-In'],
  ],
  '/app/bucket-list': [
    ['bucket-list', 'Bucket lists'],
    ['passport', 'Passport'],
    ['achievements', 'Limy & rewards'],
  ],
  '/app/profile': [
    ['profile', 'Profile'],
    ['settings', 'Settings'],
  ],
}
function Page() {
  const { path, db, me, friends, update, mode } = useApp()
  switch (path) {
    case '/app':
      return <Dashboard />
    case '/app/calendar':
      return <CalendarPage />
    case '/app/friends':
      return <Friends />
    case '/app/secret-plans':
      return <SecretPlans />
    case '/app/drop-in':
      return <DropIns />
    case '/app/achievements':
      return <Rewards />
    case '/app/circles':
      return <Circles />
    case '/app/rooms':
      return <Rooms />
    case '/app/plans':
      return <Plans />
    case '/app/inbox':
      return (
        <>
          {mode === 'cloud' && <Messages key={location.search} />}
          <Plans inbox />
        </>
      )
    case '/app/bucket-list':
      return <BucketPage />
    case '/app/passport':
      return <Passport />
    case '/app/profile':
      return <ProfilePage />
    case '/app/settings':
      return <Settings />
    case '/app/ask-limy':
    case '/app/discover':
    case '/app/roulette':
    case '/app/vibe-match':
      return <Ideas />
  }
  if (path.startsWith('/room/')) return <Room id={path.slice(6)} />
  const event =
    path.startsWith('/event/') && db.events.find((e) => e.id === path.slice(7) && canAccess(e, me.id))
  if (event)
    return (
      <EventPage
        event={event}
        viewer={me}
        people={friends}
        viewerZone={me.zone}
        blocked={me.blocked}
        shareMemories={db.profiles.find((p) => p.id === event.owner)?.privacy.memories}
        initialTab={
          new URLSearchParams(location.search).get('tab') === 'chat'
            ? 'Chat'
            : new URLSearchParams(location.search).get('tab') === 'memories'
              ? 'Memories'
              : undefined
        }
        onBlock={(id) => update((d, p) => block(d, p, id), 'Person blocked')}
        onChange={(next) =>
          update((d) => {
            const i = d.events.findIndex((e) => e.id === next.id)
            if (i < 0) throw Error('This event is unavailable.')
            d.events[i] = next
            if (next.status === 'completed')
              d.buckets.forEach((b) =>
                b.items.forEach((w) => {
                  if (w.eventId === next.id) w.done = true
                }),
              )
          })
        }
        onBack={() => go('/app/plans')}
        onPassport={() => go('/app/passport')}
        mode={mode}
        locationAllowed={me.privacy.location}
      />
    )
  return (
    <Panel>
      <Empty
        title="We couldn’t open that page"
        action={
          <Route to="/app" className="ap-text">
            Go home
          </Route>
        }
      >
        Check your link and workspace. Private plans are only visible to participants.
      </Empty>
    </Panel>
  )
}
const labels = {
  local: 'Local · This browser only',
  demo: 'Sample crew · Fictional',
  cloud: 'Personal account',
}
function Shell({ add }: { add: () => void }) {
  const { mode, db, me, path, switchUser, plan, update, notify } = useApp()
  const [menu, show] = useState(false),
    [profile, pick] = useState(false)
  const main = useRef<HTMLElement>(null)
  const sidebar = useRef<HTMLElement>(null)
  const count = me.privacy.notifications
    ? db.alerts
      ? db.alerts.filter((n) => !n.opened).length
      : db.events.reduce(
          (n, e) =>
            n +
            (canAccess(e, me.id)
              ? unreadCount(e, me.id) + Number(!e.rsvp[me.id] && e.status === 'upcoming')
              : 0),
          0,
        ) +
        db.links.filter((l) => !l.accepted && l.to === me.id).length +
        db.circles.filter((c) => c.invited.includes(me.id)).length
    : 0
  const [rail, collapse] = useState(() => localStorage.getItem('limego.sidebar') === 'rail')
  const nav =
    path.startsWith('/event/') || path.startsWith('/room/')
      ? '/app/plans'
      : (Object.keys(tabs).find((k) => tabs[k].some(([slug]) => '/app/' + slug === path)) ?? path)
  const links = tabs[nav]
  const sub = links?.find(([slug]) => '/app/' + slug === path)
  useEffect(() => {
    show(false)
    pick(false)
    document.title = (sub?.[1] ?? routes.find(([to]) => to === nav)?.[1] ?? 'Profile') + ' · LimeGo'
    main.current?.focus({ preventScroll: true })
  }, [path, nav])
  useEffect(() => {
    if (!menu) return
    sidebar.current?.querySelector<HTMLElement>('a[aria-current]')?.focus()
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') show(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menu])
  useEffect(() => {
    const raw = sessionStorage.getItem('fw.intent')
    if (!raw) return
    sessionStorage.removeItem('fw.intent')
    try {
      const data = JSON.parse(raw)
      const a = activities.find((a) => a.id === data.activityId)
      if (data.kind === 'plan')
        plan({
          activityId: a?.id,
          title: typeof data.title === 'string' ? data.title.slice(0, 70) : undefined,
        })
      if (!a) return
      if (data.kind === 'save')
        update((_, p) => {
          if (!p.saved.includes(a.id)) p.saved.push(a.id)
        }, 'Idea saved')
      if (data.kind === 'bucket') update((d, p) => collect(d, p, a), 'Added to your bucket list')
    } catch {
      notify('Open the activity again to continue.')
    }
  }, [plan, update, notify])
  useEffect(() => {
    const match = () =>
      update((_, p) => {
        p.vibes++
      }, 'It’s a match!')
    window.addEventListener('freewhen:vibe', match)
    return () => window.removeEventListener('freewhen:vibe', match)
  }, [update])
  return (
    <div className={'ap-frame' + (rail ? ' lg-rail' : '')}>
      {menu && (
        <button type="button" aria-label="Close navigation" className="ap-dim" onClick={() => show(false)} />
      )}
      <aside ref={sidebar} id="app-menu" className={'ap-side' + (menu ? ' open' : '')}>
        <div className="ap-row">
          <Brand />
          {menu && (
            <button className="ap-menu-btn" aria-label="Hide menu" onClick={() => show(false)}>
              <XIcon size={21} />
            </button>
          )}
        </div>
        <button
          type="button"
          className="lg-collapse"
          aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'}
          title={rail ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => {
            localStorage.setItem('limego.sidebar', rail ? 'full' : 'rail')
            collapse(!rail)
          }}
        >
          <SidebarSimpleIcon size={22} weight="bold" />
          <span>Collapse</span>
        </button>
        <nav aria-label="Workspace" onClick={() => show(false)}>
          <Glide value={nav + (rail ? 'rail' : '') + menu} />
          {routes.map(([to, title, Icon]) => (
            <Route
              key={to}
              to={to}
              aria-label={title}
              title={rail ? title : undefined}
              aria-current={nav === to ? 'page' : undefined}
            >
              <Icon aria-hidden="true" weight={nav === to ? 'fill' : 'bold'} />
              <span>{title}</span>
              {to === '/app/inbox' && count > 0 && <em>{count}</em>}
            </Route>
          ))}
        </nav>
        <button
          className="ap-side-user"
          title={rail ? 'Profile and settings' : undefined}
          aria-label="Switch profile"
          onClick={() => {
            show(false)
            pick(true)
          }}
        >
          <Avatar index={me.avatar} size={40} />
          <span>{me.name}</span>
          <DotsThreeIcon size={21} weight="bold" />
        </button>
      </aside>
      <div className="ap-main" inert={menu}>
        <header className="ap-bar">
          <button
            className="ap-menu-btn"
            aria-label="Open navigation"
            aria-controls="app-menu"
            aria-expanded={menu}
            onClick={() => show(true)}
          >
            <ListIcon weight="bold" size={23} />
          </button>
          <Brand />
          {sub && links ? (
            <nav className="lg-segments" aria-label="Section">
              <Glide value={path} />
              {links.map(([slug, name]) => (
                <Route key={slug} to={'/app/' + slug} aria-current={sub[0] === slug ? 'page' : undefined}>
                  {name}
                </Route>
              ))}
            </nav>
          ) : (
            <button className="ap-label" onClick={() => pick(true)}>
              {labels[mode]}
            </button>
          )}
          <Companion />
          <div className="ap-actions">
            {path !== '/app' && (
              <Button aria-label="Make a plan" onClick={() => plan()}>
                <PlusIcon weight="bold" />
                Make a plan
              </Button>
            )}
            <Route className="ap-round lg-mail" aria-label="Open inbox" to="/app/inbox">
              {count > 0 && <i />}
              <EnvelopeSimpleIcon weight="bold" aria-label="Open inbox" size={22} />
            </Route>
            <button className="ap-round" onClick={() => pick(true)} aria-label="Profile menu">
              <Avatar index={me.avatar} size={42} />
            </button>
          </div>
        </header>
        {mode === 'demo' && (
          <small className={'ap-demo-note' + (sub ? ' sub' : '')}>Sample crew · Fictional</small>
        )}
        <main className="ap-content" tabIndex={-1} ref={main} key={location.pathname + location.search}>
          <Suspense fallback={<p role="status">Opening your plans…</p>}>
            <Page />
          </Suspense>
        </main>
      </div>
      {profile && (
        <Modal title={me.name} close={() => pick(false)}>
          <div className="ap-label">{labels[mode]}</div>
          <div className="ap-actions">
            <Button
              onClick={() => {
                pick(false)
                go('/app/profile')
              }}
            >
              Edit profile
            </Button>
            <Button
              tone="soft"
              onClick={() => {
                pick(false)
                go('/app/settings')
              }}
            >
              Settings
            </Button>
          </div>
          {mode !== 'cloud' && (
            <>
              <h3>Switch profile</h3>
              <small>
                {mode === 'demo'
                  ? 'Everyone in this workspace is fictional.'
                  : 'Local profiles share one browser and can be opened by anyone using it.'}
              </small>
              <div className="ap-pills">
                {db.profiles.map((p) => (
                  <button
                    key={p.id}
                    aria-pressed={me.id === p.id}
                    onClick={() => {
                      pick(false)
                      switchUser(p.id)
                    }}
                  >
                    <Avatar index={p.avatar} size={29} />
                    {p.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {mode === 'local' && (
            <Button
              tone="ink"
              onClick={() => {
                pick(false)
                add()
              }}
            >
              Add local guest
            </Button>
          )}
          {mode !== 'demo' && (
            <button className="ap-text" onClick={() => chooseMode('demo')}>
              Explore sample crew
            </button>
          )}
          {mode !== 'local' && (
            <button className="ap-text" onClick={() => chooseMode('local')}>
              Open local workspace
            </button>
          )}
          {cloudReady &&
            (mode === 'cloud' ? (
              <Button
                tone="soft"
                onClick={async () => {
                  try {
                    await (await import('../data/cloud')).signOut()
                    location.assign(at('/'))
                  } catch (e) {
                    notify((e as Error).message)
                  }
                }}
              >
                Sign out
              </Button>
            ) : (
              <a className="ap-text" href={at('/app?cloud=1')}>
                Open personal account
              </a>
            ))}
          <a href={at('/')} className="ap-text">
            Back to the website
          </a>
        </Modal>
      )}
    </div>
  )
}
const params = new URLSearchParams(location.search)
const chosen = sessionStorage.getItem('fw.mode')
const mode: Mode = params.has('cloud')
  ? 'cloud'
  : params.has('local')
    ? 'local'
    : params.has('demo')
      ? 'demo'
      : chosen === 'demo' || chosen === 'cloud' || chosen === 'local'
        ? chosen
        : cloudReady
          ? 'cloud'
          : 'local'
const key = 'fw.viewer.' + mode
const route = () => routePath().replace(/\/$/, '') + location.search
function remember(id: string) {
  if (mode === 'cloud') return
  localStorage.setItem(key, id)
  sessionStorage.setItem(key, id)
}
function sound() {
  if (!window.AudioContext || document.hidden) return
  try {
    const ctx = new AudioContext(),
      o = ctx.createOscillator(),
      v = ctx.createGain()
    o.frequency.setValueAtTime(480, ctx.currentTime)
    o.frequency.exponentialRampToValueAtTime(165, ctx.currentTime + 0.068)
    v.gain.setValueAtTime(0.03, ctx.currentTime)
    v.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.082)
    o.connect(v).connect(ctx.destination)
    o.onended = () => void ctx.close()
    o.start()
    o.stop(ctx.currentTime + 0.09)
  } catch {
    /* A device can disable audio. */
  }
}
export default function Platform() {
  const roomId = routePath().match(/^\/room\/([a-f0-9-]{36})$/i)?.[1]
  const [guest, showGuest] = useState(Boolean(roomId && localStorage.getItem('limego.guest.' + roomId)))
  const [hints, prefill] = useState<{ name: string; username: string }>()
  const [offline, disconnect] = useState(!navigator.onLine)
  useEffect(() => {
    const check = () => disconnect(!navigator.onLine)
    window.addEventListener('offline', check)
    window.addEventListener('online', check)
    return () => {
      window.removeEventListener('offline', check)
      window.removeEventListener('online', check)
    }
  }, [])
  const [db, setDb] = useState<Workspace>(),
    [viewer, setViewer] = useState('')
  const [page, visit] = useState(route),
    [issue, fail] = useState(''),
    [adding, add] = useState(false)
  const [toast, say] = useState(''),
    [seed, open] = useState<PlanSeed>(),
    [saving, wait] = useState(false)
  const adapter = useRef<Adapter>(null),
    current = useRef<Workspace>(null),
    pending = useRef(false)
  const timer = useRef(0)
  const notify = useCallback((msg: string) => {
    clearTimeout(timer.current)
    say(msg)
    timer.current = window.setTimeout(() => say(''), 3400)
  }, [])
  const receive = useCallback((data: Workspace) => {
    current.current = data
    setDb(data)
  }, [])
  const plan = useCallback((options: PlanSeed = {}) => open(options), [])
  const switchUser = (id: string) => {
    if (mode === 'cloud') return
    remember(id)
    setViewer(id)
    add(false)
    open(undefined)
    if (!routePath().startsWith('/room/') || !location.search.includes('invite=')) go('/app')
  }
  useEffect(() => {
    sessionStorage.setItem('fw.mode', mode)
    let unsubscribe: (() => void) | undefined,
      live = true
    async function init() {
      const { adapter: a, id } =
        mode === 'cloud'
          ? await (await import('../data/cloud')).connect()
          : { adapter: localAdapter(mode), id: sessionStorage.getItem(key) || localStorage.getItem(key) }
      const data = await a.read()
      if (!live) return
      if (mode === 'cloud') prefill((await import('../data/cloud')).profileHints)
      adapter.current = a
      setViewer(
        mode === 'cloud' ? id! : (data.profiles.find((p) => p.id === id)?.id ?? data.profiles[0]?.id ?? ''),
      )
      receive(data)
      unsubscribe = a.listen(receive, fail)
    }
    const onRoute = () => {
      visit(route())
      open(undefined)
      add(false)
    }
    window.addEventListener('popstate', onRoute)
    void init().catch((e) => fail(e.message))
    return () => {
      live = false
      unsubscribe?.()
      window.removeEventListener('popstate', onRoute)
      clearTimeout(timer.current)
    }
  }, [receive])
  const persist = useCallback(
    async (next: Workspace, message?: string, after?: () => void) => {
      const a = adapter.current
      if (!a || pending.current) return
      fail('')
      pending.current = true
      if (mode === 'cloud') wait(true)
      const initial = current.current
      try {
        await a.write(next)
        if (current.current === initial) receive(next)
        after?.()
        if (message) notify(message)
      } catch (error) {
        fail((error as Error).message)
        try {
          receive(await a.read())
        } catch {
          fail('Unable to reopen this workspace. Reload and try again.')
        }
      } finally {
        pending.current = false
        wait(false)
      }
    },
    [notify, receive],
  )
  const update = useCallback<AppState['update']>(
    (fn, message, after) => {
      if (!current.current || pending.current) return
      try {
        const next = structuredClone(current.current)
        const p = next.profiles.find((p) => p.id === viewer)
        if (!p) return
        fn(next, p)
        void persist(next, message, after)
      } catch (error) {
        fail((error as Error).message)
      }
    },
    [persist, viewer],
  )
  const me = db?.profiles.find((p) => p.id === viewer)
  useEffect(() => {
    if (!me?.privacy.sound) return
    const click = (e: MouseEvent) => {
      if (e.isTrusted && (e.target as Element).closest('button:not(:disabled)')) sound()
    }
    window.addEventListener('click', click)
    return () => window.removeEventListener('click', click)
  }, [me?.privacy.sound])
  const warning = issue && (
    <div className="ap-alert" role="alert">
      {issue}{' '}
      <button className="ap-text" onClick={() => location.reload()}>
        Reload
      </button>
      {db && (
        <button className="ap-text" onClick={() => fail('')}>
          Dismiss
        </button>
      )}
    </div>
  )
  if (!db && guest && roomId && issue === 'Sign in to continue.')
    return <GuestAccess id={roomId} back={() => showGuest(false)} />
  if (!db)
    return (
      <div className="fw-platform ap-onboard-wrap">
        <Panel>
          <Brand />
          {issue === 'Sign in to continue.' && cloudReady ? (
            <>
              {roomId && params.has('invite') && (
                <Button onClick={() => showGuest(true)}>Join room as guest</Button>
              )}
              <AccountAccess guest={() => (roomId ? showGuest(true) : location.assign(at('/#guest')))} />
            </>
          ) : issue ? (
            <>
              {warning}
              <a href={at('/')}>Return home</a>
            </>
          ) : (
            <p role="status">Opening your workspace…</p>
          )}
        </Panel>
      </div>
    )
  const path = page.split('?')[0]
  return (
    <div className={'fw-platform' + (me && !me.privacy.motion ? ' no-motion' : '')}>
      {warning}
      {mode === 'cloud' && offline && (
        <div className="ap-alert" role="alert">
          Offline · Changes cannot be saved until you reconnect.
        </div>
      )}
      {saving && (
        <div className="ap-saving" role="status">
          Saving…
        </div>
      )}
      {!me || adding ? (
        <div className="ap-onboard-wrap" inert={saving}>
          <Setup
            account={mode === 'cloud'}
            hints={hints}
            taken={db.profiles.map((p) => p.username)}
            exit={adding ? () => add(false) : undefined}
            save={(profile) => {
              if (mode === 'cloud') profile.id = viewer
              void persist({ ...db, profiles: [...db.profiles, profile] }, undefined, () => {
                remember(profile.id)
                setViewer(profile.id)
                add(false)
                if (adding && !location.search.includes('invite=')) go('/app')
              })
            }}
          />
        </div>
      ) : (
        <Hub.Provider
          value={{
            db,
            me,
            mode,
            path,
            saving,
            issue,
            friends: friendsOf(db, me.id),
            update,
            notify,
            switchUser,
            plan,
          }}
        >
          <div inert={saving}>
            <Shell key={me.id} add={() => add(true)} />
            {seed && <CreatePlan seed={seed} close={() => open(undefined)} />}
          </div>
          {toast && (
            <div className="ap-toast" role="status">
              {toast}
            </div>
          )}
        </Hub.Provider>
      )}
    </div>
  )
}

import { useState } from 'react'
import { Sun, Brand } from '../components/Brand'
import { Avatar, friendNames } from '../components/Avatar'
import { profile, toggle, type Profile, type Visibility } from '../data/model'
import { preset } from '../time/overlap'
import { Button, Panel, People, Heading, Share, Confirm } from './ui'
import { chooseMode, useApp } from './context'
import { CheckIcon } from '@phosphor-icons/react'
const zones = Array.from(
  new Set([Intl.DateTimeFormat().resolvedOptions().timeZone, 'UTC', ...Intl.supportedValuesOf('timeZone')]),
)
const visibility: Visibility[] = ['Friends', 'Selected', 'Only me']
const tags = [
  'Food & drinks',
  'Sports',
  'Gaming',
  'Nature',
  'Creative',
  'Travel',
  'Fitness',
  'Relaxation',
  'Photography',
  'Cooking',
  'Indoor activities',
]
export function Setup({
  existing,
  save,
  taken,
  exit,
  account = false,
}: {
  existing?: Profile
  save: (p: Profile) => void
  taken: string[]
  exit?: () => void
  account?: boolean
}) {
  const [draft, set] = useState(() => existing ?? profile('', '', 0, zones[0], 'Evenings'))
  const [stage, step] = useState(0)
  const [when, typical] = useState('Evenings')
  const patch = (data: Partial<Profile>) => set({ ...draft, ...data })
  const duplicate = taken.includes(draft.username)
  return (
    <div className={existing ? 'ap-form' : 'ap-onboard'}>
      {!existing && (
        <aside>
          <Brand />
          <h1>
            Good times
            <br />
            start here.
          </h1>
          <img src="/art/travel.webp" alt="Limy ready to go with his suitcase" />
          <div className="ap-row">
            <b>{account ? 'Personal account' : 'Local profile · This browser only'}</b>
            {!account && (
              <button className="ap-text" onClick={() => chooseMode('demo')}>
                Explore sample crew
              </button>
            )}
          </div>
        </aside>
      )}
      <form
        className="ap-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!draft.username || !draft.name.trim() || duplicate) return
          if (!existing && stage === 0) {
            step(1)
            return
          }
          save({ ...draft, name: draft.name.trim(), weekly: existing ? draft.weekly : preset(when) })
        }}
      >
        {!existing && (
          <>
            <div className="ap-label">
              <Sun /> {stage === 0 ? 'Your profile' : 'Your preferences'} · {stage + 1} / 2
            </div>
            <h2>{stage ? 'What’s your vibe?' : 'Who’s coming?'}</h2>
            <p>
              {stage
                ? 'Choose the things you enjoy. You can change these later.'
                : account
                  ? 'Set up your personal FreeWhen profile.'
                  : 'Plan as a guest. No account or email required.'}
            </p>
          </>
        )}
        {(existing || !stage) && (
          <>
            <div className="ap-avatar-picker" role="group" aria-label="Choose your avatar">
              {friendNames.map((name, i) => (
                <button
                  type="button"
                  aria-label={'Avatar ' + (i + 1)}
                  key={name}
                  aria-pressed={draft.avatar === i}
                  onClick={() => patch({ avatar: i })}
                >
                  <Avatar index={i} size={56} />
                  {draft.avatar === i && <CheckIcon weight="bold" />}
                </button>
              ))}
            </div>
            <label>
              Display name
              <input
                autoComplete="given-name"
                autoFocus
                required
                maxLength={35}
                placeholder="Your name"
                value={draft.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
            <label>
              Username
              <input
                autoComplete="username"
                required
                pattern="[a-z0-9_]{3,22}"
                minLength={3}
                maxLength={22}
                placeholder="summerfriend"
                value={draft.username}
                onChange={(e) =>
                  patch({ username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })
                }
              />
              <small>
                {duplicate ? 'This username is taken.' : '3–22 letters, numbers or underscores.'}
              </small>
            </label>
            <label>
              Time zone
              <select value={draft.zone} onChange={(e) => patch({ zone: e.target.value })}>
                {zones.map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {(existing || stage === 1) && (
          <>
            <div className="ap-pills">
              {tags.map((tag) => (
                <button
                  type="button"
                  key={tag}
                  aria-pressed={draft.preferences.includes(tag)}
                  onClick={() => patch({ preferences: toggle(draft.preferences, tag) })}
                >
                  {tag}
                </button>
              ))}
            </div>
            <div className="ap-fields">
              {!existing && (
                <label>
                  Usually free
                  <select value={when} onChange={(e) => typical(e.target.value)}>
                    {['Evenings', 'Weekends', 'Lunch', 'Start empty'].map((i) => (
                      <option key={i}>{i}</option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Budget per person (USD)
                <input
                  type="number"
                  min={0}
                  max={100000}
                  required
                  value={draft.budget}
                  onChange={(e) => patch({ budget: +e.target.value })}
                />
              </label>
            </div>
            {!existing && (
              <>
                <label>
                  Who sees your free time?
                  <select
                    value={draft.privacy.availability}
                    onChange={(e) =>
                      patch({
                        privacy: {
                          ...draft.privacy,
                          availability: e.target.value as Visibility,
                          now: e.target.value as Visibility,
                        },
                      })
                    }
                  >
                    {visibility
                      .filter((v) => v !== 'Selected')
                      .map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                  </select>
                </label>
                <label className="ap-toggle">
                  <input
                    type="checkbox"
                    checked={draft.privacy.notifications}
                    onChange={(e) =>
                      patch({ privacy: { ...draft.privacy, notifications: e.target.checked } })
                    }
                  />
                  Show reminders in FreeWhen
                </label>
              </>
            )}
          </>
        )}
        <div className="ap-actions">
          {!existing && stage === 1 && (
            <Button tone="soft" onClick={() => step(0)}>
              Back
            </Button>
          )}
          <Button type="submit" disabled={duplicate || !draft.name.trim() || draft.username.length < 3}>
            {existing ? 'Save profile' : stage ? 'Open FreeWhen' : 'Continue'}
          </Button>
          {exit && (
            <Button tone="soft" onClick={exit}>
              Cancel
            </Button>
          )}
        </div>
        {!existing && !account && (
          <a href="/" className="ap-text">
            Return to landing page
          </a>
        )}
      </form>
    </div>
  )
}
export function ProfilePage() {
  const { me, db, update, mode } = useApp()
  return (
    <>
      <Heading
        label="About you"
        action={
          <Share
            url={
              location.origin + '/app/friends?user=' + encodeURIComponent(me.username) + '&' + mode + '=1'
            }
            title="Share your profile"
            detail={
              mode === 'cloud'
                ? 'Only your username appears in the link.'
                : 'Local profile. This link can be opened from another profile in this browser.'
            }
          />
        }
      >
        Your profile
      </Heading>
      <Panel>
        <Setup
          existing={me}
          save={(next) => update((_, p) => Object.assign(p, next), 'Profile updated')}
          taken={db.profiles.filter((p) => p.id !== me.id).map((p) => p.username)}
        />
      </Panel>
    </>
  )
}
const controls = [
  ['requests', 'Allow friend requests'],
  ['circles', 'Accept Circle invitations'],
  ['secret', 'Participate in Secret Plans'],
  ['notifications', 'Show in-app reminders'],
  ['location', 'Allow meeting areas in invitations'],
  ['memories', 'Offer shared memory captions'],
  ['companion', 'Show Limy in the app'],
  ['motion', 'Allow companion and interface motion'],
  ['sound', 'Play soft interaction sounds'],
] as const
export function Settings() {
  const { me, db, update, mode, friends } = useApp()
  const [erase, setErase] = useState(false)
  return (
    <>
      <Heading label="Your boundaries">Settings & privacy</Heading>
      <div className="ap-columns">
        <Panel>
          <h2>Sharing</h2>
          {(['availability', 'now'] as const).map((key) => (
            <label key={key}>
              {key === 'now' ? 'Calendar-independent Free Now status' : 'Your availability'}
              <select
                value={me.privacy[key]}
                onChange={(e) =>
                  update((_, p) => {
                    p.privacy[key] = e.target.value as Visibility
                  })
                }
              >
                {visibility.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ))}
          {[me.privacy.availability, me.privacy.now].includes('Selected') && (
            <>
              <p>Choose individual friends or add the current members of a Circle.</p>
              <People
                people={friends}
                selected={me.privacy.selected}
                onChange={(ids) =>
                  update((_, p) => {
                    p.privacy.selected = ids
                  })
                }
              />
              {db.circles
                .filter((c) => c.members.includes(me.id))
                .map((c) => (
                  <Button
                    key={c.id}
                    tone="soft"
                    onClick={() =>
                      update((_, p) => {
                        p.privacy.selected = Array.from(
                          new Set([...p.privacy.selected, ...c.members.filter((id) => id !== me.id)]),
                        )
                      })
                    }
                  >
                    Add {c.name}
                  </Button>
                ))}
            </>
          )}
          <h3>Blocked people</h3>
          {me.blocked.length ? (
            me.blocked.map((id) => (
              <div className="ap-row" key={id}>
                {db.profiles.find((p) => p.id === id)?.name}
                <Button
                  tone="soft"
                  onClick={() =>
                    update((_, p) => {
                      p.blocked = p.blocked.filter((x) => x !== id)
                    })
                  }
                >
                  Unblock
                </Button>
              </div>
            ))
          ) : (
            <p>No one is blocked.</p>
          )}
          {me.rejected.length > 0 && (
            <Button
              tone="soft"
              onClick={() =>
                update((_, p) => {
                  p.rejected = []
                })
              }
            >
              Restore dismissed ideas
            </Button>
          )}
        </Panel>
        <Panel>
          <h2>Preferences</h2>
          {controls
            .filter(([key]) => mode !== 'local' || key !== 'secret')
            .map(([key, text]) => (
              <label className="ap-toggle" key={key}>
                <input
                  type="checkbox"
                  checked={me.privacy[key]}
                  onChange={(e) =>
                    update((d, p) => {
                      p.privacy[key] = e.target.checked
                      if (key === 'secret' && !e.target.checked)
                        d.interests = d.interests.filter((r) => r.from !== p.id && r.to !== p.id)
                    })
                  }
                />
                {text}
              </label>
            ))}
          <small>Device motion settings take priority. Sound is off until you enable it.</small>
        </Panel>
      </div>
      {mode !== 'cloud' && (
        <Panel>
          <h3>This browser</h3>
          <p>
            Local profiles share this device. Switch profiles to try invitations. Anyone using this browser
            can open them.
          </p>
          <Button tone="red" onClick={() => setErase(true)}>
            Clear {mode === 'demo' ? 'sample' : 'local'} workspace
          </Button>
        </Panel>
      )}
      {erase && (
        <Confirm
          close={() => setErase(false)}
          title="Clear this workspace?"
          label="Clear workspace"
          accept={() => {
            Object.keys(sessionStorage)
              .filter((k) => k.startsWith('fw.vibes.') || k === 'fw.window' || k === 'fw.intent')
              .forEach((k) => sessionStorage.removeItem(k))
            localStorage.removeItem('freewhen.v2.' + mode)
            localStorage.removeItem('fw.viewer.' + mode)
            sessionStorage.removeItem('fw.viewer.' + mode)
            chooseMode('local')
          }}
        >
          This removes all profiles, events and memories in the {mode} workspace on this device.
        </Confirm>
      )}
    </>
  )
}

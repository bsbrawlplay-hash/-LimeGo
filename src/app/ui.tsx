import { at } from '../paths'
import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react'
import {
  ArrowUpRightIcon,
  CopyIcon,
  QrCodeIcon,
  XIcon,
  CheckIcon,
  ShareNetworkIcon,
} from '@phosphor-icons/react'
import { Avatar } from '../components/Avatar'
import { go, useApp } from './context'
import type { Person } from '../events/domain'

export function Button({
  children,
  tone = 'lime',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'ink' | 'soft' | 'lime' | 'red' | 'white' }) {
  return (
    <button type="button" className={'ap-btn ap-' + tone + ' ' + className} {...p}>
      {children}
    </button>
  )
}
export function Route({
  to,
  children,
  className = '',
  ...rest
}: {
  to: string
  className?: string
  children: ReactNode
  'aria-current'?: 'page'
  'aria-label'?: string
  title?: string
}) {
  return (
    <a
      {...rest}
      href={at(to)}
      className={className}
      onClick={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          e.preventDefault()
          go(to)
        }
      }}
    >
      {children}
    </a>
  )
}
export function Heading({
  label,
  children,
  action,
}: {
  label: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <header className="ap-head">
      <div>
        <div className="ap-label">{label}</div>
        <h1>{children}</h1>
      </div>
      {action}
    </header>
  )
}
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={'ap-panel ' + className}>{children}</section>
}
export function Empty({
  children,
  title,
  action,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="ap-empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const { saving, issue } = useApp() ?? { saving: false, issue: '' }
  const ref = useRef<HTMLDialogElement>(null!)
  useEffect(() => {
    const node = ref.current
    const before = document.documentElement.style.overflow
    node.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      node.close()
      document.documentElement.style.overflow = before
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'ap-dialog' + (wide ? ' ap-wide' : '')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="ap-sheet">
        <header className="ap-row">
          <h2>{title}</h2>
          <button aria-label="Close dialog" type="button" className="ap-round" onClick={close}>
            <XIcon weight="bold" size={20} />
          </button>
        </header>
        {issue && <p role="alert">{issue}</p>}
        {saving && <p role="status">Saving…</p>}
        {children}
      </div>
    </dialog>
  )
}
export function Confirm({
  title,
  children,
  accept,
  label = 'Confirm',
  close,
}: {
  title: string
  children: ReactNode
  accept: () => void
  label?: string
  close: () => void
}) {
  return (
    <Modal title={title} close={close}>
      <p>{children}</p>
      <div className="ap-actions">
        <Button tone="soft" onClick={close}>
          Keep it
        </Button>
        <Button
          tone="red"
          onClick={() => {
            accept()
            close()
          }}
        >
          {label}
        </Button>
      </div>
    </Modal>
  )
}
export function People({
  people,
  selected,
  onChange,
}: {
  people: Person[]
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  return (
    <div className="ap-pills">
      {people.map((p) => (
        <button
          type="button"
          key={p.id}
          aria-pressed={selected.includes(p.id)}
          onClick={() =>
            onChange(selected.includes(p.id) ? selected.filter((id) => id !== p.id) : [...selected, p.id])
          }
        >
          <Avatar index={p.avatar} size={29} />
          {p.name}
          {selected.includes(p.id) && <CheckIcon aria-hidden="true" weight="bold" />}
        </button>
      ))}
    </div>
  )
}
export function Share({ url, title, detail }: { url: string; title: string; detail: string }) {
  const [open, setOpen] = useState(false)
  const [image, setImage] = useState(''),
    [copied, setCopied] = useState('')
  useEffect(() => {
    if (!open) return
    let current = true
    import('qrcode')
      .then((m) => m.toDataURL(url, { width: 232, margin: 2, color: { dark: '#153c2e', light: '#fffdf8' } }))
      .then((img) => {
        if (current) setImage(img)
      })
      .catch(() => setImage(''))
    return () => {
      current = false
    }
  }, [url, open])
  return (
    <>
      <Button
        tone="soft"
        onClick={() => {
          setCopied('')
          setOpen(true)
        }}
      >
        <QrCodeIcon size={19} weight="bold" />
        Share
      </Button>
      {open && (
        <Modal close={() => setOpen(false)} title={title}>
          <p>{detail}</p>
          {image && <img className="ap-qr" alt="QR code for this link" src={image} />}
          <input aria-label="Link to share" readOnly value={url} onFocus={(e) => e.target.select()} />
          <div className="ap-actions">
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url)
                  setCopied('Link copied')
                } catch {
                  setCopied('Select the link to copy it manually.')
                }
              }}
            >
              <CopyIcon weight="bold" />
              Copy link
            </Button>
            {typeof navigator.share === 'function' && (
              <Button tone="soft" onClick={() => navigator.share({ url, title }).catch(() => {})}>
                <ShareNetworkIcon />
                Share via…
              </Button>
            )}
          </div>
          <p role="status">{copied}</p>
        </Modal>
      )}
    </>
  )
}
export function CardLink({
  title,
  to,
  body,
  color,
  art,
}: {
  title: string
  to: string
  body: string
  color: string
  art: string
}) {
  return (
    <Route to={to} className="ap-destination">
      <div style={{ background: color }}>
        <h3>
          {title}
          <ArrowUpRightIcon weight="bold" />
        </h3>
        <p>{body}</p>
        <img alt="" src={'/art/' + art + '.png'} />
      </div>
    </Route>
  )
}

import { at, routePath } from './paths'
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'

class Recovery extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="fw-recovery" role="alert">
        <img alt="" src="/art/travel.webp" width={220} />
        <h1>That page didn’t load.</h1>
        <p>Try again with browser storage enabled. Your saved plans haven’t been cleared.</p>
        <button className="action" onClick={() => location.reload()}>
          Try again
        </button>
        <a href={at('/')}>LimeGo home</a>
      </main>
    )
  }
}
const Page =
  routePath() === '/'
    ? lazy(() => import('./App').then((m) => ({ default: m.App })))
    : lazy(() => import('./app/Platform'))
createRoot(document.getElementById('root')!).render(
  <Recovery>
    <Suspense
      fallback={
        <div role="status" className="fw-boot">
          <img alt="Opening LimeGo" width={54} height={54} src="/mark.svg" />
        </div>
      }
    >
      <Page />
    </Suspense>
  </Recovery>,
)

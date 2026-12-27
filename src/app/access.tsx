import { lazy, Suspense } from 'react'
import { chooseMode } from './context'
export const cloudReady = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
const Auth = lazy(() => import('../data/Auth').then((m) => ({ default: m.Auth })))
export function AccountAccess({ guest }: { guest: () => void }) {
  return (
    <Suspense fallback={<p>Opening sign-in…</p>}>
      <Auth onLocal={() => chooseMode('local')} onGuest={guest} />
    </Suspense>
  )
}

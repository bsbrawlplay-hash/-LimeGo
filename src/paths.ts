// Project Pages serves the same entry point for every reload and invitation.
const base = import.meta.env.BASE_URL
export function at(path: string) {
  if (base === '/' || !path.startsWith('/')) return path
  if (path === '/' || path.startsWith('/#')) return base + path.slice(1)
  return base + '?p=' + path.slice(1).replace('?', '&')
}
export function routePath(url: URL | Location = location) {
  if (base === '/') return url.pathname
  if (url.pathname !== base) return url.pathname.slice(base.length - 1)
  return '/' + (new URLSearchParams(url.search).get('p') || '')
}
export const share = (path: string) => location.origin + at(path)

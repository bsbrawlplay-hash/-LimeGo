import type { Activity } from './catalog'
import { toyUrl, toyTone, toyId } from './toys'
export function Toy({
  activity,
  className = '',
  eager = false,
}: {
  activity: Activity
  className?: string
  eager?: boolean
}) {
  return (
    <img
      className={'lg-toy ' + className}
      data-toy={toyId(activity)}
      draggable={false}
      alt=""
      src={toyUrl(activity)}
      width={650}
      height={500}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}
export function Postcard({ activity }: { activity: Activity }) {
  return (
    <div className="ds-postcard" style={{ backgroundColor: toyTone(activity) }}>
      <Toy activity={activity} />
    </div>
  )
}

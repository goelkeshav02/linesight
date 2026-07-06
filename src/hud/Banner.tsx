import { useAppStore } from '../state/store'

export function Banner() {
  const banner = useAppStore((s) => s.banner)
  if (!banner) return null
  return <div className="banner">{banner}</div>
}

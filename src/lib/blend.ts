import { Source } from '../sim/types'

/**
 * Mirrors the `location_waits` SQL view's blending rule (see README):
 * official overrides crowd overrides predicted. wait_minutes always carries
 * the winning tier's value and `source` labels which tier won.
 */
export function blendWait(
  predicted: number | null,
  crowd: number | null,
  official: number | null
): { wait_minutes: number; source: Source } {
  if (official != null) return { wait_minutes: official, source: 'official' }
  if (crowd != null) return { wait_minutes: crowd, source: 'crowd' }
  return { wait_minutes: predicted ?? 0, source: 'predicted' }
}

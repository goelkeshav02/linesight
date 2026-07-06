import { Color } from 'three'
import { COLOR_AMBER, COLOR_GREEN, COLOR_RED, WAIT_AMBER_MAX, WAIT_GREEN_MAX } from '../config/constants'

export type Severity = 'green' | 'amber' | 'red'

export function severityOf(waitMinutes: number): Severity {
  if (waitMinutes < WAIT_GREEN_MAX) return 'green'
  if (waitMinutes <= WAIT_AMBER_MAX) return 'amber'
  return 'red'
}

export function severityColor(waitMinutes: number): string {
  const s = severityOf(waitMinutes)
  return s === 'green' ? COLOR_GREEN : s === 'amber' ? COLOR_AMBER : COLOR_RED
}

const _a = new Color()
const _b = new Color()

/** Smoothly interpolated severity color for animating a wait-time transition over `t` (0-1). */
export function lerpSeverityColor(fromMinutes: number, toMinutes: number, t: number): Color {
  _a.set(severityColor(fromMinutes))
  _b.set(severityColor(toMinutes))
  return _a.lerp(_b, t)
}

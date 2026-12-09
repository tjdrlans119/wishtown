import type { Point } from './worldModel'
export type InputProps = {
  onTap: (p: Point) => void
  onDirection: (p: Point) => void
  disabled?: boolean
  label: string
}
export const neutral = { x: 0, y: 0 }
export function stick(x: number, y: number): Point {
  const length = Math.hypot(x, y)
  if (length < 6) return neutral
  const force = Math.min(1, length / 34)
  return { x: (x / length) * force, y: (y / length) * force }
}

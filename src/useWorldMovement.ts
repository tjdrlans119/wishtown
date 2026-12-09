import { useEffect, useRef, useState } from 'react'
import { useIsFocused } from 'expo-router'
import { canWalk, distance, ground, spawn, worldWidth, worldDepth, type Room, type Point } from './worldModel'
import { neutral } from './worldInputTypes'
export function useWorldMovement(onMove: () => void, disabled: boolean, room: Room, initial = spawn, edits?: import('./community').MapEdits) {
  const [position, setPosition] = useState(initial)
  const [steering, setSteering] = useState(false)
  const current = useRef(initial)
  const direction = useRef(neutral)
  const destination = useRef<Point | null>(null)
  const focused = useIsFocused()
  const blocked = disabled || !focused
  useEffect(() => {
    if (blocked) {
      direction.current = neutral
      destination.current = null
      setSteering(false)
      return
    }
    let handle = 0,
      before = 0
    function update(now: number) {
      const dt = before ? Math.min(0.035, (now - before) / 1000) : 1 / 60
      before = now
      const point = current.current
      const target = destination.current
      let next = point
      if (target) {
        const dx = (target.x - point.x) * worldWidth,
          dy = (target.y - point.y) * worldDepth
        const length = Math.hypot(dx, dy)
        const fraction = Math.min(1, (6.6 * dt) / Math.max(0.0001, length))
        next = { x: point.x + (target.x - point.x) * fraction, y: point.y + (target.y - point.y) * fraction }
        if (fraction === 1) {
          destination.current = null
          setSteering(false)
        }
      } else if (direction.current.x || direction.current.y) {
        next = ground({
          x: point.x + (direction.current.x * 6.6 * dt) / worldWidth,
          y: point.y + (direction.current.y * 6.6 * dt) / worldDepth,
        })
      }
      if (!canWalk(room, next, edits)) {
        const horizontal = { x: next.x, y: point.y }
        const vertical = { x: point.x, y: next.y }
        next =
          canWalk(room, horizontal, edits) && distance(horizontal, point) > 0.00001
            ? horizontal
            : canWalk(room, vertical, edits) && distance(vertical, point) > 0.00001
              ? vertical
              : point
        if (next === point && target) {
          destination.current = null
          setSteering(false)
        }
      }
      if (distance(next, point) > 0) {
        current.current = next
        setPosition(next)
      }
      handle = requestAnimationFrame(update)
    }
    handle = requestAnimationFrame(update)
    return () => cancelAnimationFrame(handle)
  }, [blocked, room, edits])
  function move(point: Point) {
    if (blocked) return
    onMove()
    direction.current = neutral
    const target = ground(point)
    destination.current = distance(current.current, target) > 0.001 ? target : null
    setSteering(!!destination.current)
  }
  function steer(vector: Point) {
    const moving = !!(vector.x || vector.y) && !blocked
    if (moving) {
      if (!direction.current.x && !direction.current.y) onMove()
      destination.current = null
      direction.current = vector
      setSteering(true)
    } else {
      const wasMoving = !!(direction.current.x || direction.current.y)
      direction.current = neutral
      if (wasMoving) setSteering(!!destination.current)
    }
  }
  return { position, steering, move, steer }
}

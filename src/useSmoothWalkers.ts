import { useEffect, useRef, useState } from 'react'
import type { Point, Walker } from './worldModel'

type WalkTrack = { from: Point; target: Walker; started: number; duration: number }

function sample(track: WalkTrack, now: number): Walker {
  const elapsed = now - track.started
  if (elapsed >= track.duration) return track.target
  const t = Math.max(0, elapsed / track.duration)
  return {
    ...track.target,
    x: track.from.x + (track.target.x - track.from.x) * t,
    y: track.from.y + (track.target.y - track.from.y) * t,
  }
}

export function useSmoothWalkers(received: Walker[], active: boolean, interval: number) {
  const tracks = useRef(new Map<string, WalkTrack>())
  const [walkers, setWalkers] = useState<Walker[]>([])

  useEffect(() => {
    if (!active) return
    const now = performance.now()
    const next = new Map<string, WalkTrack>()
    for (const walker of received) {
      const previous = tracks.current.get(walker.player)
      if (!previous) {
        next.set(walker.player, { from: walker, target: walker, started: now, duration: 0 })
      } else if (walker.x !== previous.target.x || walker.y !== previous.target.y) {
        next.set(walker.player, {
          from: sample(previous, now),
          target: walker,
          started: now,
          duration: interval,
        })
      } else {
        next.set(walker.player, { ...previous, target: walker })
      }
    }
    tracks.current = next
    let animation = 0
    function update(time: number) {
      setWalkers(Array.from(next.values(), (track) => sample(track, time)))
      if (Array.from(next.values()).some((track) => time < track.started + track.duration)) {
        animation = requestAnimationFrame(update)
      }
    }
    update(now)
    return () => cancelAnimationFrame(animation)
  }, [received, active, interval])

  return walkers
}

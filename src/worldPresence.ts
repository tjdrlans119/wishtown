import { useEffect, useRef, useState } from 'react'
import { useIsFocused } from 'expo-router'
import { demoHeartbeat, demoPresenceEnabled } from './demoPresence'
import { useSmoothWalkers } from './useSmoothWalkers'
import { demoBlockedPlayers } from './repository'
import type { Avatar, Point, Room, Walker } from './worldModel'

import type { Moment } from './WorldMoments'

const noWalkers: Walker[] = []

export function useNeighbors(room: Room, avatar: Avatar, point: Point, moment?: Moment) {
  const active = useIsFocused()
  const [demoPeers, setDemoPeers] = useState<{ room: Room; peers: Walker[] }>({ room, peers: [] })
  const [removal, setRemoval] = useState<'world_kicked' | 'world_banned' | null>(null)
  const banned = !!removal
  const latest = useRef(point)
  latest.current = point
  const latestMoment = useRef(moment)
  latestMoment.current = moment
  useEffect(() => {
    if (!active || banned || !demoPresenceEnabled) return
    const controller = new AbortController()
    let busy = false
    let lastSuccess = 0
    const send = async () => {
      if (busy) return
      busy = true
      try {
        const [peers, blocked] = await Promise.all([
          demoHeartbeat(room, avatar, latest.current, controller.signal, latestMoment.current),
          demoBlockedPlayers(),
        ])
        lastSuccess = Date.now()
        if (!controller.signal.aborted)
          setDemoPeers({ room, peers: peers.filter((p) => !blocked.includes(p.player)) })
      } catch (error) {
        if (
          !controller.signal.aborted &&
          error instanceof Error &&
          (error.message === 'world_banned' || error.message === 'world_kicked')
        )
          setRemoval(error.message)
        if (!controller.signal.aborted && Date.now() - lastSuccess > 12000) setDemoPeers({ room, peers: [] })
      } finally {
        busy = false
      }
    }
    void send()
    const timer = setInterval(send, 400)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', send)
    return () => {
      clearInterval(timer)
      controller.abort()
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', send)
    }
  }, [active, room, avatar, banned])
  return {
    peers: useSmoothWalkers(demoPeers.room === room ? demoPeers.peers : noWalkers, active && !banned, 420),
    removal,
    rejoin: () => setRemoval(null),
  }
}

import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { Platform } from 'react-native'
import { blockedText } from './data'
import { type Avatar, type Room, type Point, type Walker, spawn } from './worldModel'

const origin = process.env.EXPO_PUBLIC_COMMUNITY_ORIGIN ?? ''
export const demoPresenceEnabled =
  Platform.OS === 'web' ? process.env.EXPO_PUBLIC_DEMO_PRESENCE === '1' || !!origin : !!origin
let nativePlayer: Promise<string> | undefined
async function loadNativePlayer() {
  const key = 'wishlock.demo-player'
  const stored = await AsyncStorage.getItem(key)
  if (stored) return stored
  const id = randomUUID()
  await AsyncStorage.setItem(key, id)
  return id
}
let player: string | undefined
function playerId() {
  if (player) return player
  const key = 'wishlock.demo-player'
  try {
    player = localStorage.getItem(key) ?? randomUUID()
    localStorage.setItem(key, player)
  } catch {
    player = randomUUID()
  }
  return player
}
export function demoSpawn(): Point {
  if (!demoPresenceEnabled || Platform.OS !== 'web') return spawn
  const fraction = parseInt(playerId().slice(0, 4), 16) / 65535
  return { x: 0.39 + fraction * 0.22, y: spawn.y }
}

export async function demoHeartbeat(
  room: Room,
  avatar: Avatar,
  point: Point,
  signal: AbortSignal,
  moment?: import('./WorldMoments').Moment,
) {
  if (Platform.OS !== 'web')
    nativePlayer ??= loadNativePlayer().catch((error) => {
      nativePlayer = undefined
      throw error
    })
  const player = nativePlayer ? await nativePlayer : playerId()
  const response = await fetch(origin + '/_wishlock/presence', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player, room, ...avatar, ...point, moment }),
    signal,
  })
  if (response.status === 403) {
    const { code } = await response.json()
    if (code === 'world_banned' || code === 'world_kicked') throw new Error(code)
  }
  if (!response.ok) throw new Error('Presence unavailable')
  const peers: Walker[] = await response.json()
  return peers.filter((peer) => !blockedText(peer.name))
}

import initialCities from './initialCities.json'
import { useQuery } from '@tanstack/react-query'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { Platform } from 'react-native'
import type { Code } from './cities'

const endpoint = (process.env.EXPO_PUBLIC_COMMUNITY_ORIGIN || '') + '/_wishlock/community'
const available = Platform.OS === 'web' || !!process.env.EXPO_PUBLIC_COMMUNITY_ORIGIN
const initial = initialCities as Code[]
interface Board {
  open: Code[]
  paused?: Code[]
  preparing?: Code[]
  releases: { month: string; code: Code; count: number }[]
  counts: Partial<Record<Code, number>>
  next: string
}
async function readResponse(response: Response) {
  if (response.ok) return response.json()
  const body = await response.json().catch(() => null)
  throw new Error(typeof body?.code === 'string' ? body.code : 'service_unavailable')
}
export function communityError(error: unknown): 'cityClosed' | 'requestInvalid' | 'serviceRetry' {
  if (error instanceof Error) {
    if (error.message === 'city_closed') return 'cityClosed'
    if (error.message === 'invalid_request') return 'requestInvalid'
  }
  return 'serviceRetry'
}
let identity: Promise<string> | undefined
async function identify() {
  const saved = await AsyncStorage.getItem('wishlock.community.player')
  if (saved) return saved
  const id = randomUUID()
  await AsyncStorage.setItem('wishlock.community.player', id)
  return id
}
export function useCommunity() {
  return useQuery<Board>({
    queryKey: ['community'],
    enabled: available,
    refetchInterval: 30000,
    staleTime: 15000,
    queryFn: async () => {
      const response = await fetch(endpoint)
      return readResponse(response)
    },
  })
}
const emptyCodes: Code[] = []
export const useOpenCities = () => useCommunity().data?.open ?? (available ? emptyCodes : initial)
async function post(payload: object) {
  identity ??= identify().catch((error) => {
    identity = undefined
    throw error
  })
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, player: await identity }),
  })
  return readResponse(response)
}
export function submitProposal(kind: 'vote' | 'build', code: Code, idea?: string): Promise<Board> {
  return post({ kind, code, idea })
}
type Proposal = { id: number; code: Code; idea: string; status: string; reason?: string }
export function useMyProposals(open: boolean) {
  return useQuery<Proposal[]>({
    queryKey: ['my-proposals'],
    enabled: available && open,
    refetchInterval: 5000,
    queryFn: () => post({ kind: 'mine' }),
  })
}

export type RankedGame = 'exercise' | 'maple' | 'math'
export type Ranking = { best: number | null; top: { name: string; score: number; mine: boolean }[] }
export type MathQuestion = { ticket: string; prompt: string; unit: number; score: number }
export function mathQuestion(
  code: Code,
  previous?: { ticket: string; answer: number },
  round?: string,
): Promise<MathQuestion | { correct: false }> {
  return post({ kind: 'math', code, round, ...previous })
}
export function readRanking(
  code: Code,
  game: RankedGame,
  record?: { name: string; score: number; ticket?: string; round?: string },
): Promise<Ranking> {
  return post({ kind: 'scores', code, game, ...record })
}

export type MapProp = {
  id: string
  kind: 'tree' | 'building' | 'bench' | 'lamp' | 'school' | 'lake' | 'maple' | 'cafe' | 'gym'
  name?: string
  x: number
  y: number
  scale: number
  rotation: number
}
export type MapEdits = {
  moved?: Record<string, { x: number; y: number }>
  items: MapProp[]
  hidden: { id: string; name: string }[]
}
export function useMapProps(room: Code) {
  return useQuery<MapEdits>({
    queryKey: ['map-props', room],
    enabled: available,
    refetchInterval: 5000,
    queryFn: async () => {
      const origin = process.env.EXPO_PUBLIC_COMMUNITY_ORIGIN || ''
      const response = await fetch(origin + '/_wishlock/map?room=' + encodeURIComponent(room))
      return readResponse(response)
    },
  })
}

import { useCallback, useEffect, useState } from 'react'
import { randomUUID } from 'expo-crypto'
import { useQueryClient } from '@tanstack/react-query'
import { repository, localOwner } from './repository'
import type { RewardGame } from './walletTypes'

export function useGameReward(game: RewardGame) {
  const cache = useQueryClient()
  const [round, setRound] = useState<string | null>(null)
  const [state, setState] = useState<'ready' | 'posting' | 'paid' | 'error'>('ready')
  const [retryCount, setRetryCount] = useState(0)
  const [result, setResult] = useState<{ id: string; score: number } | null>(null)
  const begin = useCallback(async () => {
    const id = randomUUID()
    setResult(null)
    setRound(id)
    setState('ready')
    return id
  }, [])
  const finish = useCallback(
    (score: number) => {
      if (!round || score <= 0) return
      setResult((old) => (old?.id === round ? old : { id: round, score }))
    },
    [round],
  )
  useEffect(() => {
    if (!result) return
    let active = true
    setState('posting')
    async function pay() {
      if (!result) return
      await repository.rewardGame({ id: result.id, score: result.score, game })
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['points', localOwner] }),
        cache.invalidateQueries({ queryKey: ['point-history', localOwner] }),
      ])
      if (active) setState('paid')
    }
    void pay().catch(() => {
      if (active) setState('error')
    })
    return () => {
      active = false
    }
  }, [result, retryCount, game, cache])
  return {
    round,
    begin,
    finish,
    state,
    retry: () => setRetryCount((n) => n + 1),
    locked: !!result && state !== 'paid',
  }
}

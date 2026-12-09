import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Platform } from 'react-native'
import { useIsFocused } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio'
import * as Haptics from 'expo-haptics'
import { repository } from './repository'

type Notice =
  | 'prayerStopped'
  | 'prayerDone'
  | 'prayerLimit'
  | 'supportStopped'
  | 'supportDone'
  | 'supportAlready'
  | 'stageMax'
  | 'error'
type RitualKind = 'prayer' | 'support'
type Attempt = {
  kind: RitualKind
  id?: string
  timer?: ReturnType<typeof setInterval>
  started: number
  submitting?: boolean
}
export function usePrayer(user: string | null, soundEnabled: boolean) {
  const chimes = useAudioPlayer(require('../assets/audio/wish-sparkle.wav'))
  const complete = useAudioPlayer(require('../assets/audio/wish-complete.wav'))
  const mayPlay = useRef(false)
  const audible = useRef(soundEnabled)
  audible.current = soundEnabled
  const pauseChimes = useCallback(() => {
    chimes.pause()
    void chimes.seekTo(0).catch(() => undefined)
  }, [chimes])
  useEffect(() => {
    if (Platform.OS !== 'web')
      void setAudioModeAsync({
        playsInSilentMode: false,
        interruptionMode: 'mixWithOthers',
        shouldPlayInBackground: false,
      }).catch(() => undefined)
  }, [])
  useEffect(() => {
    if (!soundEnabled) {
      pauseChimes()
      complete.pause()
    }
  }, [soundEnabled, pauseChimes, complete])
  const focused = useIsFocused()
  const [status, setStatus] = useState<{ remaining: number; duration: number; kind: RitualKind } | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [release,setRelease]=useState<{wish:string;started:number}|null>(null)
  useEffect(()=>{if(release){const timer=setTimeout(()=>setRelease(null),4600);return ()=>clearTimeout(timer)}},[release])
  const attempt = useRef<Attempt | null>(null)
  const query = useQueryClient()
  const stop = useCallback(
    (announce = true) => {
      mayPlay.current = false
      const active = attempt.current
      if (!active) {
        complete.pause()
        return
      }
      pauseChimes()
      if (active.submitting) return
      attempt.current = null
      if (active.timer) clearInterval(active.timer)
      if (active.id) {
        const cancel = active.kind === 'support' ? repository.cancelSupport : repository.cancelPrayer
        void cancel(active.id).catch(() => undefined)
      }
      setStatus(null)
      if (announce) setNotice(active.kind === 'support' ? 'supportStopped' : 'prayerStopped')
    },
    [pauseChimes, complete],
  )
  useEffect(() => {
    if (!focused) stop()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') stop()
    })
    const visibility = () => {
      if (document.hidden) stop()
    }
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', visibility)
    return () => {
      subscription.remove()
      if (Platform.OS === 'web') document.removeEventListener('visibilitychange', visibility)
    }
  }, [focused, stop])
  useEffect(() => () => stop(false), [stop, user])
  async function start(wish: string, kind: RitualKind = 'prayer', expected = 8) {
    if (!user || !focused || attempt.current) return
    const active: Attempt = { kind, started: 0 }
    const begin = kind === 'support' ? repository.startSupport : repository.startPrayer
    const finish = kind === 'support' ? repository.finishSupport : repository.finishPrayer
    const cancel = kind === 'support' ? repository.cancelSupport : repository.cancelPrayer
    attempt.current = active
    mayPlay.current = true
    if (audible.current) {
      complete.pause()
      chimes.volume = 0.55
      chimes.loop = false
      chimes.play()
    }
    setStatus({ remaining: expected * 1000, duration: expected * 1000, kind })
    setNotice(null)
    try {
      const response = await begin(wish)
      const [id, secondsText] = response.split(':')
      const seconds = Number(secondsText)
      const accepted = !!id && seconds >= 8 && seconds <= 24 && seconds % 8 === 0
      if (attempt.current !== active) {
        if (accepted) void cancel(id).catch(() => undefined)
        return
      }
      if (!accepted) {
        pauseChimes()
        attempt.current = null
        setStatus(null)
        setNotice(
          response === 'limit'
            ? 'prayerLimit'
            : response === 'already'
              ? 'supportAlready'
              : response === 'max'
                ? 'stageMax'
                : 'error',
        )
        return
      }
      const duration = seconds * 1000
      active.id = id
      active.started = performance.now()
      if (audible.current) {
        chimes.loop = seconds > 8
        void chimes.seekTo(0).catch(() => undefined)
      }
      setStatus({ remaining: duration, duration, kind })
      if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined)
      active.timer = setInterval(() => {
        const remaining = Math.max(0, duration - (performance.now() - active.started))
        if (remaining === 0 && AppState.currentState === 'background') {
          stop()
          return
        }
        setStatus({ remaining, duration, kind })
        if (remaining > 0) return
        active.submitting = true
        pauseChimes()
        clearInterval(active.timer)
        void finish(id)
          .then((result) => {
            setNotice(
              result === 'completed'
                ? kind === 'support'
                  ? 'supportDone'
                  : 'prayerDone'
                : result === 'limit'
                  ? 'prayerLimit'
                  : 'error',
            )
            if (result === 'completed') {
              if(kind==='prayer' && seconds===24 && mayPlay.current)setRelease({wish,started:Date.now()})
              if (mayPlay.current && audible.current) {
                complete.volume = 0.6
                void complete.seekTo(0).catch(() => undefined)
                complete.play()
              }
              if (kind === 'support') {
                void query.invalidateQueries({ queryKey: ['wish', user, wish] })
                void query.invalidateQueries({ queryKey: ['wishes'] })
              } else {
                void query.invalidateQueries({ queryKey: ['points', user] })
                void query.invalidateQueries({ queryKey: ['wish', user, wish] })
                void query.invalidateQueries({ queryKey: ['room-own'] })
                void query.invalidateQueries({ queryKey: ['counts'] })
                void query.invalidateQueries({ queryKey: ['wishes'] })
              }
              if (Platform.OS !== 'web')
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
                  () => undefined,
                )
            }
          })
          .catch(() => setNotice('error'))
          .finally(() => {
            if (attempt.current === active) {
              attempt.current = null
              setStatus(null)
            }
          })
      }, 50)
    } catch {
      if (attempt.current === active) {
        pauseChimes()
        attempt.current = null
        setStatus(null)
        setNotice('error')
      }
    }
  }
  return { status, notice, start, stop, release }
}

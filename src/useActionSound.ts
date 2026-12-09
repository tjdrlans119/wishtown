import { useCallback, useEffect } from 'react'
import { useAudioPlayer } from 'expo-audio'
import { usePrefs } from './session'
import type { ParkActionKind } from './worldModel'

const clips = {
  correct: require('../assets/audio/math-correct.wav'),
  wrong: require('../assets/audio/math-wrong.wav'),
  light: require('../assets/audio/math-correct.wav'),
  celebrate: require('../assets/audio/wish-complete.wav'),
  drink: require('../assets/audio/action-drink.wav'),
  sit: require('../assets/audio/action-sit.wav'),
  exercise: require('../assets/audio/action-exercise.wav'),
  maple: require('../assets/audio/action-maple.wav'),
  fish: require('../assets/audio/action-fish.wav'),
  bow: require('../assets/audio/action-bow.wav'),
  train: require('../assets/audio/action-train.wav'),
  lock: require('../assets/audio/action-lock.wav'),
  fulfilled: require('../assets/audio/wish-complete.wav'),
}

export function useActionSound() {
  const enabled = usePrefs(p => p.ritualSound)
  const player = useAudioPlayer(null)
  const stop = useCallback(() => player.pause(), [player])
  useEffect(() => { if (!enabled) stop() }, [enabled, stop])
  function play(kind: ParkActionKind | 'lock' | 'fulfilled' | 'correct' | 'wrong') {
    if (!usePrefs.getState().ritualSound) return
    player.replace(clips[kind])
    player.volume = 0.48
    player.play()
  }
  return { play, stop }
}

import { useEffect } from 'react'
import { AppState, Platform } from 'react-native'
import { useAudioPlayer } from 'expo-audio'

export function useWorldMusic(enabled: boolean, focused: boolean, praying: boolean) {
  const player = useAudioPlayer(require('../assets/audio/tiny-toy-box.mp3'))
  useEffect(() => {
    player.loop = true
    player.volume = 0.17
  }, [player])
  useEffect(() => {
    if (!enabled || !focused || praying) {
      player.pause()
      return
    }
    if (Platform.OS === 'web') {
      const sync = () => {
        if (document.hidden) player.pause()
        else if (!player.playing) player.play()
      }
      document.addEventListener('visibilitychange', sync)
      window.addEventListener('pointerdown', sync)
      window.addEventListener('keydown', sync)
      sync()
      return () => {
        document.removeEventListener('visibilitychange', sync)
        window.removeEventListener('pointerdown', sync)
        window.removeEventListener('keydown', sync)
        player.pause()
      }
    }
    const sync = (state: string | null | undefined) => {
      if (state === 'active') player.play()
      else player.pause()
    }
    sync(AppState.currentState)
    const subscription = AppState.addEventListener('change', sync)
    return () => {
      subscription.remove()
      player.pause()
    }
  }, [player, enabled, focused, praying])
}

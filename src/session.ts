import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import type { Avatar, ZoomLevel } from './worldModel'
import { migrateLocalWallet } from './repository'

// Use the CommonJS middleware entry because Metro serves a classic script on web.
const { createJSONStorage, persist }: typeof import('zustand/middleware') = require('zustand/middleware')

type Preferences = {
  seen: boolean
  avatar: Avatar | null
  ritualSound: boolean
  worldMusic: boolean
  worldZoom: ZoomLevel
  reminder: string | null
}
export const usePrefs = create<Preferences>()(
  persist<Preferences>(
    () => ({
      seen: false,
      avatar: null,
      ritualSound: true,
      worldMusic: true,
      worldZoom: 1,
      reminder: null,
    }),
    {
      name: 'wishlock.preferences',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
)
export function initializeLocalData() {
  return migrateLocalWallet()
}

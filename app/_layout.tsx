import { useEffect, useState } from 'react'
import { Jua_400Regular, useFonts } from '@expo-google-fonts/jua'
import { Platform, View } from 'react-native'
import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initializeLocalData } from '../src/session'
import { theme } from '../src/theme'
export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 10000 } } })
export default function Layout() {
  const [fontReady, fontError] = useFonts({ Jua_400Regular })
  const [storageReady, setStorageReady] = useState(false)
  useEffect(() => {
    void initializeLocalData()
      .finally(() => setStorageReady(true))
      .catch(() => undefined)
  }, [])
  useEffect(() => {
    if (Platform.OS === 'web') return
    let cleanup: (() => void) | undefined
    let disposed = false
    void import('../src/notifications')
      .then(({ listenNotifications }) => {
        if (!disposed)
          cleanup = listenNotifications((id) => router.push({ pathname: '/wish/[id]', params: { id } }))
      })
      .catch(() => undefined)
    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])
  if (!storageReady || (!fontReady && !fontError))
    return <View style={{ flex: 1, backgroundColor: theme.bg }} />
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
        <Stack.Screen
          name="wish/[id]"
          options={{
            presentation: 'transparentModal',
            animation: 'fade',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
        <Stack.Screen name="create" options={{ presentation: 'modal' }} />
      </Stack>
    </QueryClientProvider>
  )
}

import { Platform } from 'react-native'
import * as N from 'expo-notifications'
import { t } from './strings'

async function permission() {
  if (Platform.OS === 'android')
    await N.setNotificationChannelAsync('wishes', {
      name: t('wishes'),
      importance: N.AndroidImportance.DEFAULT,
    })
  const current = await N.getPermissionsAsync()
  const granted = (p: typeof current) => p.granted || p.ios?.status === N.IosAuthorizationStatus.PROVISIONAL
  if (!granted(current) && !granted(await N.requestPermissionsAsync()))
    throw Error('Notification permission unavailable')
}
export async function toggleReminder(old: string | null) {
  if (old) {
    await N.cancelScheduledNotificationAsync(old)
    return null
  }
  await permission()
  return N.scheduleNotificationAsync({
    content: { title: t('brand'), body: t('reminderBody') },
    trigger: {
      type: N.SchedulableTriggerInputTypes.MONTHLY,
      day: 1,
      hour: 9,
      minute: 0,
      channelId: 'wishes',
    },
  })
}
export function listenNotifications(open: (id: string) => void) {
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  })
  function handle(response: N.NotificationResponse) {
    const id = response.notification.request.content.data?.wishId
    if (typeof id === 'string') {
      open(id)
      N.clearLastNotificationResponse()
    }
  }
  const last = N.getLastNotificationResponse()
  if (last) handle(last)
  const sub = N.addNotificationResponseReceivedListener(handle)
  return () => sub.remove()
}

import { t } from '../src/strings'
import { router } from 'expo-router'
import { Text } from 'react-native'
import { Button, Page, s } from '../src/ui'
export default function NotFound() {
  return (
    <Page>
      <Text style={s.h2}>{t('unavailable')}</Text>
      <Button label={t('home')} onPress={() => router.replace('/')} />
    </Page>
  )
}

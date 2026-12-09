import { WishWelcome } from '../../src/WishWelcome'
import { usePrefs } from '../../src/session'
import { Text } from 'react-native'
import { t, useLanguage } from '../../src/strings'
import { router } from 'expo-router'
import { useOpenCities, useCommunity } from '../../src/community'
import { cityName } from '../../src/cities'
import { Button, Feedback, Page, s } from '../../src/ui'
export default function Home() {
  useLanguage()
  const board = useCommunity()
  const open = useOpenCities()
  const avatar = usePrefs((p) => p.avatar)
  if (!avatar) return <WishWelcome onSave={(avatar) => usePrefs.setState({ avatar })} />

  return (
    <Page>
      {board.isLoading || board.isError ? (
        <Feedback loading={board.isLoading} error={board.isError} retry={() => void board.refetch()} />
      ) : (
        <>
          <Text style={s.title}>{t('townPrompt')}</Text>
          {!open.length && <Text style={s.body}>{t('noCity')}</Text>}
          {open.map((code) => (
            <Button
              key={code}
              secondary
              label={cityName(code)}
              onPress={() => router.push({ pathname: '/landmark/[code]', params: { code } })}
            />
          ))}
          {board.data?.preparing?.map((code) => (
            <Text key={code} style={s.muted}>
              {cityName(code)}
            </Text>
          ))}
        </>
      )}
    </Page>
  )
}

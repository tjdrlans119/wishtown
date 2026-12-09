import { useOpenCities, useCommunity } from '../../src/community'
import { Text } from 'react-native'
import { format, t } from '../../src/strings'
import { cityName } from '../../src/cities'
import { Button, Page, s, Feedback } from '../../src/ui'
import { router, Redirect, useLocalSearchParams } from 'expo-router'
import { type Code } from '../../src/data'
import { WorldEntry } from '../../src/World'
export default function Landmark() {
  const codes = useOpenCities()
  const { code, target, placed, support, loc } = useLocalSearchParams<{
    code: Code
    target?: string
    placed?: string
    support?: string
    loc?: string
  }>()
  const board = useCommunity()
  if (board.isLoading || board.isError)
    return (
      <Page>
        <Feedback loading={board.isLoading} error={board.isError} retry={() => void board.refetch()} />
      </Page>
    )
  if (board.data?.preparing?.includes(code))
    return (
      <Page>
        <Text style={s.h2}>{cityName(code)}</Text>
        <Text style={s.body}>{format('cityPreparing', { city: cityName(code) })}</Text>
        <Button label={t('back')} onPress={() => router.replace('/')} />
      </Page>
    )
  return codes.includes(code) ? (
    <WorldEntry key={code} room={code} target={target} placed={placed === 'yes'} support={support} loc={loc} />
  ) : (
    <Redirect href="/" />
  )
}

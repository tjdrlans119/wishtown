import { useState } from 'react'
import { Text, View } from 'react-native'
import { useInfiniteQuery } from '@tanstack/react-query'
import { repository, localOwner } from './repository'
import { format, t, useLanguage } from './strings'
import { Button, Feedback, s } from './ui'
import type { PointReason } from './walletTypes'

const reasons = {
  exercise: 'pushups',
  maple: 'leafGame',
  fish: 'lakeFishing',
  math: 'math',
  prayer: 'pray',
  create: 'create',
  read: 'pointRead',
  opening: 'pointOpening',
  welcome: 'pointWelcome',
  adjustment: 'pointAdjust',
} as const satisfies Record<PointReason, string>
export function RewardNotice({ state, score, retry }: { state: string; score: number; retry: () => void }) {
  if (state === 'error')
    return (
      <View style={s.section}>
        <Text style={s.muted}>{t('pointFailed')}</Text>
        {score > 0 && <Button secondary label={t('retry')} onPress={retry} />}
      </View>
    )
  if (state === 'paid')
    return (
      <Text accessibilityLiveRegion="polite" style={s.h2}>
        {format('pointPaid', { n: score })}
      </Text>
    )
  if (state === 'posting') return <Text style={s.muted}>{t('pointPosting')}</Text>
  return null
}
export function PointWallet({ balance }: { balance?: number }) {
  const language = useLanguage((s) => s.language)
  const [guide, setGuide] = useState(false)
  const history = useInfiniteQuery({
    queryKey: ['point-history', localOwner],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => repository.history(pageParam),
    getNextPageParam: (last, pages) => (last.length === 30 ? pages.length * 30 : undefined),
  })
  return (
    <View style={s.section}>
      <Text style={s.title}>{t('pointHistory')}</Text>
      <Text style={s.h2}>{balance ?? '—'} P</Text>
      <Button secondary label={t(guide ? 'closeGuide' : 'getPoints')} onPress={() => setGuide(!guide)} />
      {guide && (
        <View style={s.panel}>
          <Text style={s.body}>{t('pointGuide')}</Text>
        </View>
      )}
      <Feedback loading={history.isLoading} error={history.isError} retry={() => void history.refetch()} />
      {history.data?.pages.flat().length === 0 && <Text style={s.muted}>{t('pointEmpty')}</Text>}
      {history.data?.pages.flat().map((e) => (
        <View key={e.id} style={[s.panel, s.split]}>
          <View>
            <Text style={s.body}>{t(reasons[e.reason] ?? 'pointAdjust')}</Text>
            <Text style={s.muted}>{new Date(e.created_at).toLocaleString(language)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.h2}>
              {e.delta > 0 ? '+' : ''}
              {e.delta} P
            </Text>
            <Text style={s.muted}>
              {t('pointBalance')} · {e.balance} P
            </Text>
          </View>
        </View>
      ))}
      {history.hasNextPage && (
        <Button
          secondary
          label={t('morePoints')}
          busy={history.isFetchingNextPage}
          onPress={() => void history.fetchNextPage()}
        />
      )}
    </View>
  )
}

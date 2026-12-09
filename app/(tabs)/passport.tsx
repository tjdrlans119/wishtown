import { t } from '../../src/strings'
import { useOpenCities } from '../../src/community'
import { cityName, cityAccent } from '../../src/cities'
import { Text, View } from 'react-native'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Balloon } from '../../src/balloons'
import { summary } from '../../src/repository'
import { localOwner } from '../../src/repository'
import { Button, Chip, Feedback, Page, s } from '../../src/ui'
import { useState } from 'react'
import { useWishes } from '../../src/hooks'
import { WishItem } from '../../src/wishList'
const filters = ['all', 'active', 'achieved'] as const

export default function Passport() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('all')
  const list = useWishes(null)
  const wishes = (list.data?.pages.flat() ?? []).filter(
    (w) =>
      filter === 'all' ||
      (filter === 'achieved' ? !!w.achievedAt : !w.achievedAt && w.expiresAt > new Date().toISOString()),
  )
  const codes = useOpenCities()
  const user = localOwner
  const query = useQuery({ queryKey: ['summary', user], queryFn: summary, enabled: !!user })
  const data = query.data
  return (
    <Page back>
      <Text style={s.eyebrow}>Wish Town</Text>
      <Text style={s.title}>{t('passport')}</Text>
      {user && (
        <Feedback loading={query.isPending} error={query.isError} retry={() => void query.refetch()} />
      )}
      {data && (
        <View style={s.row}>
          {(
            [
              ['wishes', data.total],
              ['achieved', data.fulfilled],
              ['received', data.luck],
            ] as const
          ).map(([key, value]) => (
            <View key={key} style={[s.panel, { flex: 1, alignItems: 'center', minHeight: 87 }]}>
              <Text style={s.h2}>{value}</Text>
              <Text style={[s.muted, { textAlign: 'center' }]}>{t(key)}</Text>
            </View>
          ))}
        </View>
      )}
      {user && (
        <>
          <View style={s.wrap}>
            {filters.map((f) => (
              <Chip key={f} label={t(f)} selected={f === filter} onPress={() => setFilter(f)} />
            ))}
          </View>
          <Feedback loading={list.isPending} error={list.isError} retry={() => void list.refetch()} />
          {wishes.map((w) => (
            <WishItem key={w.id} wish={w} />
          ))}
          {list.isSuccess && !wishes.length && (
            <View style={[s.panel, s.center]}>
              <Balloon />
              <Text style={s.muted}>{t('empty')}</Text>
            </View>
          )}
          {list.hasNextPage && (
            <Button
              label={t('next')}
              secondary
              busy={list.isFetchingNextPage}
              onPress={() => void list.fetchNextPage()}
            />
          )}
          <Button label={t('create')} onPress={() => router.push('/create')} />
        </>
      )}
      <View style={[s.wrap, { gap: 10 }]}>
        {codes.map((code) => {
          const visited = data?.codes.includes(code)
          return (
            <View
              key={code}
              style={[
                s.panel,
                s.center,
                {
                  width: '30%',
                  flexGrow: 1,
                  maxWidth: '33%',
                  minHeight: 111,
                  opacity: visited ? 1 : 0.55,
                  borderStyle: visited ? 'solid' : 'dashed',
                  borderColor: visited ? cityAccent(code) : undefined,
                },
              ]}
            >
              <Balloon color={visited ? 'rose' : 'lavender'} size={43} />
              <Text style={[s.muted, { textAlign: 'center' }]}>{cityName(code)}</Text>
            </View>
          )
        })}
      </View>
    </Page>
  )
}

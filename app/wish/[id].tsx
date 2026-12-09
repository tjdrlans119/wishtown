import { format, t, useLanguage } from '../../src/strings'
import { NewYearBackdrop } from '../../src/NewYearBackdrop'
import { encodeWishPoint, maxWishStage, nextRitualSeconds } from '../../src/worldModel'
import { landmarkName } from '../../src/cities'
import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import Animated, { FadeIn, ZoomIn, ReduceMotion } from 'react-native-reanimated'
import Svg, { Path, Circle } from 'react-native-svg'
import { blockedText, reasons, type Wish } from '../../src/data'
import { Balloon } from '../../src/balloons'
import { repository, localOwner } from '../../src/repository'
import type { Walker } from '../../src/worldModel'
import { Paper } from '../../src/World'
import { WishSheet } from '../../src/WishSheet'
import { ShareCard } from '../../src/shareCard'
import { Button, Feedback, Field, s } from '../../src/ui'

function closeWish() {
  if (router.canGoBack()) router.back()
  else router.replace('/')
}
export default function WishPage() {
  const { id, menu } = useLocalSearchParams<{ id: string; menu?: string }>()
  const user = localOwner
  const valid = typeof id === 'string' && !!id
  const query = useQuery({
    queryKey: ['wish', user, id],
    queryFn: () => repository.get(id),
    enabled: valid,
    refetchInterval: 5000,
  })
  if (query.data) return <Detail key={id} wish={query.data} openMenu={menu === 'yes'} />
  return (
    <WishSheet onClose={closeWish}>
      <Feedback loading={valid && query.isPending} error={query.isError} retry={() => void query.refetch()} />
      {(!valid || query.isSuccess) && <Text style={s.body}>{t('unavailable')}</Text>}
    </WishSheet>
  )
}
type Overlay = 'note' | 'share' | 'delete' | 'menu' | 'report' | 'block' | 'insufficient'
function Detail({ wish, openMenu }: { wish: Wish; openMenu: boolean }) {
  const user = localOwner
  const own = wish.owner === user
  const expired = wish.expiresAt <= new Date().toISOString()
  const [expanded, setExpanded] = useState(false)
  const [overlay, setOverlay] = useState<Overlay | null>(openMenu && !own ? 'menu' : null)
  const [text, setText] = useState('')
  const [message, setMessage] = useState<'error' | 'invalid' | 'saved' | null>(null)
  const cache = useQueryClient()
  const queryKey = ['wish', user, wish.id]
  const change = useMutation({
    mutationFn: (fn: () => Promise<void>) => fn(),
    onSuccess: () => cache.invalidateQueries(),
  })
  async function action(fn: () => Promise<void>, success?: () => void) {
    if (change.isPending) return
    setMessage(null)
    try {
      await change.mutateAsync(fn)
      success?.()
    } catch {
      setMessage('error')
    }
  }
  function show(type: Overlay) {
    setText('')
    setMessage(null)
    setOverlay(type)
  }
  const actions = overlay === 'note'
  const date = new Intl.DateTimeFormat(useLanguage.getState().language, { dateStyle: 'medium' }).format(
    new Date(wish.createdAt),
  )
  const openWish = () =>
    void action(async () => {
      const result = await repository.open(wish.id)
      if (result === 'insufficient') show('insufficient')
      else if (result !== 'opened') throw Error('Unavailable')
    })
  const edit = () => router.push({ pathname: '/create', params: { edit: wish.id } })
  return (
    <>
      <WishSheet
        key={expanded ? 'expanded' : 'summary'}
        expanded={expanded}
        onClose={expanded ? () => setExpanded(false) : closeWish}
      >
        {!expanded ? (
          <>
            <View style={[s.row, { alignItems: 'center', gap: 13 }]}>
              <Paper count={wish.luck} stage={wish.stage}>
                <Balloon color={wish.balloonColor} size={43} />
              </Paper>
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={2} style={s.h2}>
                  {wish.locked ? t('wishPaper') : wish.title}
                </Text>
                <Text style={s.muted}>
                  {t('wishWritten')} {date}
                </Text>
              </View>
              {!own && <Menu onPress={() => show('menu')} label={t('report')} />}
            </View>
            <Text style={s.muted}>
              ✧ {t('received')} {wish.luck}
            </Text>
            {own && (
              <View style={[s.row, { gap: 6 }]}>
                <QuickAction label={t('shareShort')} onPress={() => show('share')} />
                {!expired && <QuickAction label={t('editShort')} onPress={edit} />}
                <QuickAction label={t('deleteShort')} onPress={() => show('delete')} danger />
              </View>
            )}
            {wish.locked ? (
              <Button label={t('openForPoint')} busy={change.isPending} onPress={openWish} />
            ) : (
              <Button secondary label={t('detailShort')} onPress={() => setExpanded(true)} />
            )}
          </>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={() => setExpanded(false)}
              style={{ alignSelf: 'flex-start', paddingVertical: 5 }}
            >
              <Text style={s.muted}>‹ {t('wishSummary')}</Text>
            </Pressable>
            <View style={[s.card, { backgroundColor: '#FFF4E4', borderColor: '#D6B890' }]}>
              <View style={[s.center, { height: 137, backgroundColor: '#22344B', overflow: 'hidden' }]}>
                <NewYearBackdrop />
                <Text style={[s.title, { color: '#FFEAC6', fontSize: 43 }]}>2027</Text>
                <Text style={[s.body, { color: '#FFF1D7' }]}>{t('newYearWish')}</Text>
              </View>
              <View style={{ padding: 20, gap: 9 }}>
                <View style={s.split}>
                  <Text style={[s.eyebrow, { flex: 1 }]}>{landmarkName(wish.code)}</Text>
                  {!own && (
                    <Menu
                      onPress={() => {
                        show('menu')
                      }}
                      label={t('report')}
                    />
                  )}
                </View>
                <View style={s.center}>
                  <Paper count={wish.luck} stage={wish.stage}>
                    <Balloon color={wish.balloonColor} size={96} />
                  </Paper>
                  {wish.achievedAt && (
                    <Animated.View
                      entering={ZoomIn.duration(420).reduceMotion(ReduceMotion.System)}
                      style={[
                        s.picked,
                        { borderRadius: 30, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6 },
                      ]}
                    >
                      <Svg width={32} height={21} viewBox="0 0 32 21" style={{ alignSelf: 'center' }}>
                        <Circle cx="8" cy="10" r="5" stroke="#96702C" strokeWidth="2" fill="none" />
                        <Path d="M13 10h15m-5 0v5m5-5v4" stroke="#96702C" strokeWidth="2" fill="none" />
                      </Svg>
                      <Text style={s.eyebrow}>{t('achieved')}</Text>
                    </Animated.View>
                  )}
                </View>
                <Animated.View entering={FadeIn.reduceMotion(ReduceMotion.System)} style={s.section}>
                  <Text style={s.h2}>{wish.locked ? t('wishPaper') : wish.title}</Text>
                  {!!wish.memo && <Text style={s.body}>{wish.memo}</Text>}
                </Animated.View>
                <Text style={s.muted}>
                  {!wish.locked && t(wish.category) + ' · '}
                  {t(wish.visibility)} ·{' '}
                  {new Intl.DateTimeFormat(useLanguage.getState().language, { dateStyle: 'medium' }).format(
                    new Date(wish.createdAt),
                  )}
                </Text>
              </View>
            </View>
            {!wish.locked && (
              <View
                style={[
                  s.panel,
                  (wish.stage ?? 0) === maxWishStage && {
                    backgroundColor: '#F7DCD5',
                    borderColor: '#C85A48',
                  },
                ]}
              >
                <Text style={[s.eyebrow, { letterSpacing: 0 }]}>
                  {format('finishStage', { n: wish.stage ?? 0 })}
                </Text>
                <Text style={s.body}>
                  {(wish.stage ?? 0) === maxWishStage
                    ? t('wishFulfilled')
                    : t('nextStage') + ' · ' + format('seconds', { n: nextRitualSeconds(wish.stage) })}
                </Text>
              </View>
            )}
            {wish.locked ? (
              <Button label={t('openForPoint')} busy={change.isPending} onPress={openWish} />
            ) : own ? (
              <>
                {!expired && (
                  <>
                    <Button
                      secondary
                      label={t('ownLocation')}
                      onPress={() =>
                        router.push({
                          pathname: '/landmark/[code]',
                          params: { code: wish.code, target: wish.id },
                        })
                      }
                    />
                    <Button secondary label={t('note')} onPress={() => show('note')} />
                  </>
                )}
                <Text style={s.muted}>
                  ✧ {wish.luck} · {t('received')}
                </Text>
                {wish.notes.map((n) => (
                  <View key={n.id} style={s.panel}>
                    <Text style={s.body}>{n.body}</Text>
                  </View>
                ))}
              </>
            ) : (
              <>
                <Button
                  label={`✧  ${t(wish.liked ? 'removeSupport' : 'supportWish')}  ·  ${wish.luck}`}
                  busy={change.isPending && !overlay}
                  onPress={() => {
                    if (!wish.liked) {
                      router.push({
                        pathname: '/landmark/[code]',
                        params: { code: wish.code, support: wish.id, loc: encodeWishPoint(wish.placement) },
                      })
                      return
                    }
                    void action(async () => {
                      await repository.removeSupport(wish.id)
                      cache.setQueryData<Wish>(queryKey, (w) =>
                        w ? { ...w, liked: false, luck: Math.max(0, w.luck - 1) } : w,
                      )
                    })
                  }}
                />
              </>
            )}
          </>
        )}
        {!overlay && message && (
          <Text accessibilityLiveRegion="polite" style={s.body}>
            {t(message)}
          </Text>
        )}
      </WishSheet>
      {overlay && (
        <Modal
          visible
          onRequestClose={() => {
            if (!change.isPending) setOverlay(null)
          }}
          animationType="fade"
          transparent
          presentationStyle="overFullScreen"
        >
          <WishSheet
            expanded={overlay === 'share' || overlay === 'report' || overlay === 'note'}
            onClose={() => setOverlay(null)}
            closeDisabled={change.isPending}
          >
            {overlay === 'share' && (
              <>
                <Text style={s.h2}>{t('share')}</Text>
                <ShareCard wish={wish} />
              </>
            )}
            {overlay === 'menu' && (
              <>
                <Button secondary label={t('report')} onPress={() => show('report')} />
                <Button secondary label={t('block')} onPress={() => show('block')} />
              </>
            )}
            {overlay === 'report' && (
              <>
                <Text style={s.h2}>{t('report')}</Text>
                {reasons.map((reason) => (
                  <Button
                    key={reason}
                    secondary
                    disabled={change.isPending}
                    label={t(reason)}
                    onPress={() =>
                      void action(
                        () => repository.report(wish.id, false, reason),
                        () => {
                          setOverlay(null)
                          setMessage('saved')
                        },
                      )
                    }
                  />
                ))}
              </>
            )}
            {overlay === 'block' && (
              <Button
                busy={change.isPending}
                label={t('block')}
                onPress={() =>
                  void action(
                    async () => {
                      await repository.block(wish.owner)
                      cache.setQueriesData<Walker[]>({ queryKey: ['worldNeighbors'] }, (old) =>
                        old?.filter((peer) => peer.player !== wish.owner),
                      )
                      cache.setQueriesData<InfiniteData<Wish[]>>({ queryKey: ['wishes'] }, (old) =>
                        old
                          ? {
                              ...old,
                              pages: old.pages.map((page) =>
                                page.filter((item) => item.owner !== wish.owner),
                              ),
                            }
                          : old,
                      )
                    },
                    () => {
                      setOverlay(null)
                      router.canGoBack() ? router.back() : router.replace('/')
                    },
                  )
                }
              />
            )}
            {overlay === 'delete' && (
              <>
                <Text style={s.h2}>{t('deleteWish')}</Text>
                <Text style={s.body}>{t('confirmDeleteWish')}</Text>
                <Button
                  busy={change.isPending}
                  label={t('deleteWish')}
                  onPress={() =>
                    void action(
                      () => repository.remove(wish.id),
                      () => {
                        setOverlay(null)
                        closeWish()
                      },
                    )
                  }
                />
                <Button
                  secondary
                  label={t('cancel')}
                  disabled={change.isPending}
                  onPress={() => setOverlay(null)}
                />
              </>
            )}
            {overlay === 'insufficient' && (
              <>
                <Text style={s.h2}>{t('lowPoints')}</Text>
                <Text style={s.body}>{t('earnPoints')}</Text>
                <Button
                  label={landmarkName('KR')}
                  onPress={() => {
                    setOverlay(null)
                    router.replace('/')
                  }}
                />
              </>
            )}
            {actions && (
              <>
                <Field label={t('note')} value={text} onChangeText={setText} maxLength={300} multiline />
                <Button
                  busy={change.isPending}
                  label={t('send')}
                  onPress={() => {
                    if (!text.trim() || blockedText(text)) {
                      setMessage('invalid')
                      return
                    }
                    void action(
                      () => repository.note(wish.id, text.trim()),
                      () => setOverlay(null),
                    )
                  }}
                />
              </>
            )}
            {message && (
              <Text accessibilityRole="alert" style={s.body}>
                {t(message)}
              </Text>
            )}
          </WishSheet>
        </Modal>
      )}
    </>
  )
}
function Menu({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ padding: 10 }}
    >
      <Text style={s.h2}>···</Text>
    </Pressable>
  )
}

function QuickAction({
  label,
  onPress,
  danger = false,
}: {
  label: string
  onPress: () => void
  danger?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.chip, s.center, { flex: 1, opacity: pressed ? 0.65 : 1 }]}
    >
      <Text style={[s.muted, danger && { color: '#A44739' }]}>{label}</Text>
    </Pressable>
  )
}

import { Balloon } from '../src/balloons'
import { balloonChoices } from '../src/balloonColors'
import { t } from '../src/strings'
import { useActionSound } from '../src/useActionSound'
import { useOpenCities } from '../src/community'
import { cityName } from '../src/cities'
import { useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { randomUUID } from 'expo-crypto'
import {
  blankDraft,
  blockedText,
  categories,
  wishCreationCost,
  wishPointsRequired,
  type Code,
  type Draft,
} from '../src/data'
import { repository, localOwner } from '../src/repository'
import { usePrefs } from '../src/session'
import { Button, Chip, Feedback, Field, Page, s } from '../src/ui'
import { WishPlacementPicker } from '../src/WishPlacementPicker'
import { encodeWishPoint } from '../src/worldModel'

const steps = ['choosePlace', 'chooseBalloon', 'write', 'choosePlacement'] as const
export default function Create() {
  const codes = useOpenCities()
  const { code, edit, ritual } = useLocalSearchParams<{ code?: Code; edit?: string; ritual?: string }>()
  const old = useQuery({
    queryKey: ['wish', localOwner, edit],
    queryFn: () => repository.get(edit!),
    enabled: !!edit,
  })

  if (edit && !old.data)
    return (
      <Page back>
        <Feedback loading={old.isLoading} error={old.isError} retry={() => void old.refetch()} />
        {!old.isLoading && !old.isError && <Text style={s.body}>{t('unavailable')}</Text>}
      </Page>
    )
  if (!edit && !codes.length)
    return (
      <Page back>
        <Text style={s.body}>{t('noCity')}</Text>
      </Page>
    )
  const d = old.data
  const start = d
    ? {
        code: d.code,
        placement: d.placement,
        balloonColor: d.balloonColor,
        title: d.title,
        memo: d.memo,
        category: d.category,
      }
    : {
        ...blankDraft(),
        code: code && codes.includes(code) ? code : codes.includes('KR') ? ('KR' as const) : codes[0]!,
      }
  return (
    <Wizard key={edit ?? code ?? 'new'} editing={!!edit} ritual={ritual === 'yes'} id={edit} start={start} />
  )
}
function Wizard({
  start,
  id,
  editing,
  ritual,
}: {
  start: Draft
  id?: string
  editing: boolean
  ritual?: boolean
}) {
  const codes = useOpenCities()
  const { play: playActionSound } = useActionSound()
  const [draft, setDraft] = useState(start)
  const [wishId] = useState(() => id ?? randomUUID())
  const [step, setStep] = useState(editing || ritual ? 1 : 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'error' | 'invalid' | 'wishPointsRequired' | 'cityWishLimit' | null>(
    null,
  )
  const query = useQueryClient()
  const points = useQuery({
    queryKey: ['points', localOwner],
    queryFn: () => repository.points(),
    enabled: !editing,
  })
  const placing = step === steps.length - 1
  const insufficient = !editing && points.data !== undefined && points.data < wishCreationCost
  const patch = (value: Partial<Draft>) => setDraft((current) => ({ ...current, ...value }))
  async function proceed() {
    if (busy || (placing && insufficient)) return
    setError(null)
    if (step >= 2 && (!draft.title.trim() || blockedText(draft.title + ' ' + draft.memo))) {
      setError('invalid')
      return
    }
    if (!placing) {
      setStep(step + 1)
      return
    }
    if (!draft.placement) return
    const value = { ...draft, title: draft.title.trim(), memo: draft.memo.trim() }
    setBusy(true)
    try {
      await repository.save(value, wishId, editing)
      if (!editing) {
        playActionSound('lock')
        if (Platform.OS !== 'web')
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined)
      }
      usePrefs.setState({ seen: true })
      void query.invalidateQueries()
      if (ritual && !editing) {
        router.replace({
          pathname: '/landmark/[code]',
          params: {
            code: value.code,
            target: wishId,
            placed: 'yes',
            loc: encodeWishPoint(value.placement),
          },
        })
      } else {
        router.replace({ pathname: '/wish/[id]', params: { id: wishId } })
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : ''
      setError(
        message === wishPointsRequired
          ? 'wishPointsRequired'
          : message === 'city_wish_limit'
            ? 'cityWishLimit'
            : 'error',
      )
      if (message === wishPointsRequired) void points.refetch()
    } finally {
      setBusy(false)
    }
  }
  return (
    <Page back>
      <Text style={s.eyebrow}>{cityName(draft.code)}</Text>
      <Text style={s.title}>{t(steps[step]!)}</Text>
      {step === 0 && (
        <View style={s.wrap}>
          {codes.map((code) => (
            <Chip
              key={code}
              label={cityName(code)}
              selected={draft.code === code}
              onPress={() => patch({ code, placement: code === draft.code ? draft.placement : undefined })}
            />
          ))}
        </View>
      )}
      {step === 1 && (
        <View style={s.wrap}>
          {balloonChoices.map((color) => (
            <Pressable
              key={color}
              accessibilityRole="button"
              accessibilityState={{ selected: (draft.balloonColor ?? 'rose') === color }}
              onPress={() => patch({ balloonColor: color })}
              style={[
                s.panel,
                s.center,
                { minWidth: 68, flexGrow: 1 },
                (draft.balloonColor ?? 'rose') === color && s.picked,
              ]}
            >
              <Balloon color={color} size={44} />
              <Text style={s.body}>{t(color)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {step === 2 && (
        <>
          <Field
            label={t('title')}
            value={draft.title}
            maxLength={40}
            onChangeText={(title) => patch({ title })}
          />
          <Field
            label={t('memo')}
            value={draft.memo}
            maxLength={300}
            multiline
            onChangeText={(memo) => patch({ memo })}
          />
          <View style={s.wrap}>
            {categories.map((category) => (
              <Chip
                key={category}
                label={t(category)}
                selected={draft.category === category}
                onPress={() => patch({ category })}
              />
            ))}
          </View>
        </>
      )}
      {placing && (
        <>
          <WishPlacementPicker
            room={draft.code}
            selected={draft.placement}
            balloonColor={draft.balloonColor}
            onChange={(placement) => patch({ placement })}
            busy={busy}
          />
          <View style={[s.panel, s.row]}>
            <Balloon color={draft.balloonColor} size={40} />
            <Text style={s.body}>{draft.title}</Text>
          </View>
          {!editing && points.data !== undefined && (
            <Text style={s.body}>
              {t('pointBalance')} {points.data}P
            </Text>
          )}
        </>
      )}
      {(insufficient || error === 'wishPointsRequired') && (
        <View style={s.panel}>
          <Text accessibilityRole="alert" style={s.body}>
            {t('wishPointsRequired')}
          </Text>
          <Text style={s.h2}>{t('getPoints')}</Text>
          <Text style={s.body}>{t('pointGuide')}</Text>
        </View>
      )}
      {error && error !== 'wishPointsRequired' && (
        <Text accessibilityRole="alert" style={s.body}>
          {t(error)}
        </Text>
      )}
      <Button
        label={placing ? (editing ? t('edit') : `${t('lock')} · ${wishCreationCost}P`) : t('next')}
        disabled={placing && (!draft.placement || insufficient)}
        busy={busy}
        onPress={() => void proceed()}
      />
      {step > 0 && (
        <Button
          label={t('back')}
          secondary
          disabled={busy}
          onPress={() => {
            setError(null)
            setStep(step - 1)
          }}
        />
      )}
    </Page>
  )
}

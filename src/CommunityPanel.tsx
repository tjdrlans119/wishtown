import { format, t, translateLabel } from './strings'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useQueryClient } from '@tanstack/react-query'
import { codes, cityName, type Code } from './cities'
import { blockedText } from './data'
import { communityError, useCommunity, useMyProposals, submitProposal } from './community'
import { theme } from './theme'
import { Button, Field, s } from './ui'

export function CommunityPanel({ room }: { room: Code }) {
  const query = useCommunity()
  const cache = useQueryClient()
  const [mode, setMode] = useState<'vote' | 'build'>('vote')
  const [value, setValue] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const proposals = useMyProposals(mode === 'build')
  const board = query.data
  const candidates = codes
    .filter((c) => !board?.open.includes(c) && !board?.paused?.includes(c))
    .filter((c) => cityName(c).includes(value.trim()))
  async function send(code: Code) {
    if (!mode || busy) return
    setBusy(true)
    try {
      cache.setQueryData(['community'], await submitProposal(mode, code, value.trim()))
      if (mode === 'build') void cache.invalidateQueries({ queryKey: ['my-proposals'] })
      setMessage(mode === 'vote' ? format('voteSent', { city: cityName(code) }) : t('ideaSent'))
      setValue('')
    } catch (error) {
      setMessage(t(communityError(error)))
    } finally {
      setBusy(false)
    }
  }
  function select(next: 'vote' | 'build') {
    if (mode === next) return
    setMode(next)
    setMessage('')
    setValue('')
  }
  return (
    <View style={s.panel}>
      {board?.releases
        .slice()
        .reverse()
        .map((r) => (
          <Text key={r.month} style={s.body}>
            {format('cityRelease', { month: r.month, city: cityName(r.code), n: r.count })}
          </Text>
        ))}
      <Text style={s.h2}>{t('cityTogether')}</Text>
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: theme.line }}
      >
        {(['vote', 'build'] as const).map((tab) => {
          const selected = mode === tab
          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              disabled={busy}
              onPress={() => select(tab)}
              style={{
                flex: 1,
                minHeight: 44,
                justifyContent: 'center',
                alignItems: 'center',
                borderBottomWidth: 2,
                borderBottomColor: selected ? theme.action : 'transparent',
              }}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[s.body, { color: selected ? theme.action : theme.muted }]}
              >
                {tab === 'vote' ? t('nextCity') : format('suggestFor', { city: cityName(room) })}
              </Text>
            </Pressable>
          )
        })}
      </View>
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={s.body}>
          {message}
        </Text>
      )}
      {mode === 'vote' && (
        <>
          <Text style={s.muted}>{t('monthlyDraw')}</Text>
          <Field
            label={t('nominateCity')}
            placeholder={t('citySearch')}
            value={value}
            onChangeText={setValue}
          />
          {board &&
            candidates.map((c) => (
              <Button
                key={c}
                secondary
                disabled={busy}
                label={cityName(c) + ' · ' + format('votes', { n: board.counts[c] ?? 0 })}
                onPress={() => void send(c)}
              />
            ))}
          {board && !candidates.length && <Text style={s.muted}>{t('noCandidates')}</Text>}
        </>
      )}
      {mode === 'build' && (
        <>
          <Field
            label={t('whichPlace')}
            placeholder={room === 'KR' ? t('examplePlace') : t('describePlace')}
            value={value}
            maxLength={80}
            onChangeText={setValue}
          />
          <Button
            label={t('sendIdea')}
            disabled={busy || !board || value.trim().length < 2 || blockedText(value)}
            onPress={() => void send(room)}
          />
          <Text style={s.h2}>{t('myIdeas')}</Text>
          {proposals.isPending && !proposals.isError && <Text style={s.muted}>{t('loadingIdeas')}</Text>}
          {proposals.isError && (
            <Button secondary label={t('retryIdeas')} onPress={() => void proposals.refetch()} />
          )}
          {proposals.data?.length === 0 && <Text style={s.muted}>{t('noIdeas')}</Text>}
          {proposals.data?.map((proposal) => (
            <View key={proposal.id} style={s.panel}>
              <Text style={s.muted}>
                {cityName(proposal.code)} · {translateLabel(proposal.status)}
              </Text>
              <Text style={s.body}>{proposal.idea}</Text>
              {!!proposal.reason && (
                <Text style={s.body}>
                  {t('reason')} · {proposal.reason}
                </Text>
              )}
            </View>
          ))}
        </>
      )}
      {mode && !board && (
        <Button secondary label={t('retryCommunity')} onPress={() => void query.refetch()} />
      )}
    </View>
  )
}

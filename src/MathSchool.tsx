import { useActionSound } from './useActionSound'
import { useGameReward } from './useGameReward'
import { RewardNotice } from './PointWallet'
import { t } from './strings'
import { useEffect, useState } from 'react'
import Svg, { Path } from 'react-native-svg'
import { Modal, Text, View } from 'react-native'
import { Button, Field, Page, s } from './ui'
import { communityError, readRanking, mathQuestion, type MathQuestion, type Ranking } from './community'
import { type Code, cityName } from './cities'

export function MathSchool({
  room,
  name,
  onClose,
}: {
  room: Code
  name: string
  onClose: (points: number) => void
}) {
  const sound = useActionSound()
  const reward = useGameReward('math')
  const [solved, setSolved] = useState<{ prompt: string; answer: number }[]>([])
  const score = solved.length
  const [problem, setProblem] = useState<MathQuestion | null>(null)
  const [checking, setChecking] = useState(false)
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)
  const [finished, setFinished] = useState(false)
  const [ranking, setRanking] = useState<Ranking | null>(null)
  const [failed, setFailed] = useState<ReturnType<typeof communityError> | null>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!finished && problem) return
    if (finished && !problem) return
    let active = true
    setFailed(null)
    const pending =
      finished && problem
        ? readRanking(room, 'math', {
            name,
            score,
            ticket: problem.ticket,
            round: reward.round ?? undefined,
          }).then((result) => {
            if (active) setRanking(result)
          })
        : reward
            .begin()
            .then((round) => mathQuestion(room, undefined, round))
            .then((result) => {
              if (active && 'ticket' in result) setProblem(result)
            })
    void pending.catch((error) => {
      if (active) setFailed(communityError(error))
    })
    return () => {
      active = false
    }
  }, [finished, room, name, score, attempt, problem])
  useEffect(() => {
    if (finished && problem) reward.finish(score)
  }, [finished, problem, score, reward.finish])
  async function check() {
    if (checking || !problem) return
    const answer = Number(value.trim())
    if (!/^\d+$/.test(value.trim()) || !Number.isSafeInteger(answer)) {
      sound.play('wrong')
      setWrong(true)
      return
    }
    setChecking(true)
    setFailed(null)
    try {
      const next = await mathQuestion(room, { ticket: problem.ticket, answer }, reward.round ?? undefined)
      if (!('ticket' in next)) {
        sound.play('wrong')
        setWrong(true)
        return
      }
      sound.play('correct')
      setWrong(false)
      setValue('')
      setSolved([...solved, { prompt: problem.prompt, answer }])
      setProblem(next)
    } catch (error) {
      setFailed(communityError(error))
    } finally {
      setChecking(false)
    }
  }
  return (
    <Modal
      visible
      animationType="fade"
      onRequestClose={() => {
        if (finished && (score === 0 || reward.state === 'paid')) onClose(reward.state === 'paid' ? score : 0)
      }}
    >
      <Page>
        <Text style={s.eyebrow}>
          {cityName(room)} · {t('school')}
        </Text>
        <Text style={s.title}>{t(finished ? 'ranking' : 'math')}</Text>
        <Text style={s.body}>
          {t('score')} · {score}
        </Text>
        <RewardNotice {...reward} score={score} />
        {finished ? (
          <>
            {failed ? (
              <>
                <Text style={s.muted}>{t(failed ?? 'serviceRetry')}</Text>
                <Button label={t('retry')} onPress={() => setAttempt((a) => a + 1)} />
              </>
            ) : ranking ? (
              <View style={s.panel}>
                <Text style={s.h2}>
                  {t('best')} · {ranking.best}
                </Text>
                {ranking.top.map((record, i) => (
                  <View key={i} style={[s.split, record.mine && s.picked]}>
                    <Text style={s.body}>
                      {i + 1}. {record.name}
                    </Text>
                    <Text style={s.body}>{record.score}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={s.body}>{t('loading')}</Text>
            )}
            <Button
              secondary
              disabled={score > 0 && reward.state !== 'paid'}
              label={t('returnWorld')}
              onPress={() => onClose(reward.state === 'paid' ? score : 0)}
            />
          </>
        ) : !problem ? (
          <>
            <Text style={s.muted}>{t(failed ?? 'loading')}</Text>
            {failed && <Button label={t('retry')} onPress={() => setAttempt((a) => a + 1)} />}
            <Button
              secondary
              disabled={score > 0 && reward.state !== 'paid'}
              label={t('returnWorld')}
              onPress={() => onClose(reward.state === 'paid' ? score : 0)}
            />
          </>
        ) : (
          <>
            <Text style={s.muted}>{t('mathIntro')}</Text>
            <View style={[s.panel, { backgroundColor: '#36594e', padding: 24 }]}>
              <Text style={[s.eyebrow, { color: '#eed3a1' }]}>
                {t('unit')} {problem.unit}
              </Text>
              <Text style={[s.title, { color: '#fff9ec' }]}>{problem.prompt}</Text>
            </View>
            <Field
              label={t('answer')}
              value={value}
              onChangeText={setValue}
              keyboardType="number-pad"
              onSubmitEditing={check}
            />
            {failed && <Text style={s.muted}>{t(failed ?? 'serviceRetry')}</Text>}
            {wrong && (
              <Text accessibilityLiveRegion="polite" style={s.body}>
                {t('again')}
              </Text>
            )}
            <Button label={t('checkAnswer')} busy={checking} disabled={!value.trim()} onPress={check} />
            <Button secondary label={t('giveUp')} disabled={checking} onPress={() => setFinished(true)} />
          </>
        )}
        {!!score && (
          <View style={s.section}>
            <Text style={s.h2}>{t('solvedProblems')}</Text>
            {solved.map((entry, index) => (
              <View key={index} style={[s.panel, s.split]}>
                <Text style={[s.body, { flex: 1 }]}>
                  {index + 1}. {entry.prompt}
                </Text>
                <View style={{ minWidth: 66, height: 44, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={s.h2}>{entry.answer}</Text>
                  <Svg width={66} height={44} viewBox="0 0 66 44" style={{ position: 'absolute' }}>
                    <Path
                      d="M48 5C27 -1 4 9 5 24S37 45 53 34 64 9 45 5L36 4"
                      fill="none"
                      stroke="#be4337"
                      strokeWidth={2.6}
                      strokeLinecap="round"
                    />
                  </Svg>
                </View>
              </View>
            ))}
          </View>
        )}
      </Page>
    </Modal>
  )
}

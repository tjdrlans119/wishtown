import { setLanguage, t, useLanguage } from '../src/strings'
import { juaLicense } from '../src/constants/juaLicense'
import { MusicSettings } from '../src/MusicSettings'
import { useState } from 'react'
import { Linking, Modal, Platform, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useQueryClient } from '@tanstack/react-query'
import { legalLinks, operator } from '../src/constants/legal'
import { repository } from '../src/repository'
import { usePrefs } from '../src/session'
import { Button, Chip, Page, s } from '../src/ui'

export default function Settings() {
  const prefs = usePrefs()
  const language = useLanguage((p) => p.language)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const query = useQueryClient()
  async function task(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError(false)
    try {
      await fn()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  const [showFontLicense, setShowFontLicense] = useState(false)
  const contact = legalLinks.support?.startsWith('https://')
    ? legalLinks.support
    : operator.email
      ? `mailto:${operator.email}`
      : operator.phone
        ? `tel:${operator.phone.replace(/[^+\d]/g, '')}`
        : null
  return (
    <Page back>
      <Text style={s.title}>{t('settings')}</Text>
      <View style={s.section}>
        <Text style={s.h2}>{t('language')}</Text>
        <View style={s.wrap}>
          {(
            [
              ['ko', '한국어'],
              ['en', 'English'],
              ['ja', '日本語'],
            ] as const
          ).map(([id, label]) => (
            <Chip key={id} label={label} selected={language === id} onPress={() => setLanguage(id)} />
          ))}
        </View>
      </View>
      <MusicSettings showCredits />
      <Button
        secondary
        label="Jua · SIL Open Font License 1.1"
        onPress={() => setShowFontLicense((v) => !v)}
      />
      {showFontLicense && (
        <Text selectable style={s.muted}>
          {juaLicense}
        </Text>
      )}
      {Platform.OS !== 'web' && (
        <View style={s.wrap}>
          <Chip
            label={t('reminders')}
            selected={!!prefs.reminder}
            onPress={() =>
              void task(async () => {
                const { toggleReminder } = await import('../src/notifications')
                usePrefs.setState({ reminder: await toggleReminder(prefs.reminder) })
              })
            }
          />
        </View>
      )}
      {(['privacy', 'terms'] as const).map((type) => (
        <Button
          key={type}
          label={t(type)}
          secondary
          onPress={() => router.push({ pathname: '/legal', params: { type } })}
        />
      ))}
      {!!contact && (
        <Button secondary label={t('support')} onPress={() => void task(() => Linking.openURL(contact))} />
      )}
      <Button
        secondary
        label={t('clearLocalData')}
        onPress={() => {
          setError(false)
          setConfirm(true)
        }}
      />
      {error && !confirm && (
        <Text accessibilityRole="alert" style={s.body}>
          {t('error')}
        </Text>
      )}
      {confirm && (
        <Modal
          visible
          animationType="fade"
          presentationStyle="pageSheet"
          onRequestClose={() => {
            if (!busy) setConfirm(false)
          }}
        >
          <Page>
            <Text style={s.h2}>{t('confirmLocalData')}</Text>
            <Button
              label={t('clearLocalData')}
              busy={busy}
              onPress={() =>
                void task(async () => {
                  await repository.clearLocalData()
                  usePrefs.setState({ avatar: null, seen: false })
                  query.clear()
                  setConfirm(false)
                  router.replace('/')
                })
              }
            />
            <Button label={t('cancel')} secondary disabled={busy} onPress={() => setConfirm(false)} />
            {error && (
              <Text accessibilityRole="alert" style={s.body}>
                {t('error')}
              </Text>
            )}
          </Page>
        </Modal>
      )}
    </Page>
  )
}

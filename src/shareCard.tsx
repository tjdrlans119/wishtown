import { format, t } from './strings'
import { NewYearBackdrop } from './NewYearBackdrop'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Platform, Share, Text, View, useWindowDimensions } from 'react-native'
import * as Linking from 'expo-linking'
import * as Clipboard from 'expo-clipboard'
import * as Sharing from 'expo-sharing'
import { saveToLibraryAsync } from 'expo-media-library/legacy'
import { captureRef, releaseCapture } from 'react-native-view-shot'
import type { Wish } from './data'
import { Button, Chip, s } from './ui'
import { theme } from './theme'
export function ShareCard({ wish }: { wish: Wish }) {
  const [story, setStory] = useState(true)
  const [showMemo, setShowMemo] = useState(false)
  const memo = wish.memo.trim()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const { width } = useWindowDimensions()
  const cardWidth = Math.min(296, width - 90)
  const card = useRef<ComponentRef<typeof View>>(null)
  const [webImage, setWebImage] = useState<{ signature: string; file: File } | null>(null)
  const signature = JSON.stringify([wish.id, wish.title, memo, story, showMemo, cardWidth])
  function capture(result: 'tmpfile' | 'data-uri' | 'base64') {
    return captureRef(card, { format: 'png', result, width: 1080, height: story ? 1920 : 1080 })
  }
  useEffect(() => {
    if (Platform.OS !== 'web') return
    let cancelled = false
    void document.fonts.ready.then(async () => {
      if (cancelled || !card.current) return
      const uri = await capture('data-uri')
      const blob = await (await fetch(uri)).blob()
      if (!cancelled) setWebImage({ signature, file: new File([blob], 'wishlock-2027.png', { type: 'image/png' }) })
    }).catch(() => { if (!cancelled) setMessage(t('error')) })
    return () => { cancelled = true }
  }, [signature])
  const file = webImage?.signature === signature ? webImage.file : undefined
  async function image(action: 'copy' | 'save' | 'kakao' | 'instagram') {
    setBusy(true)
    setMessage(null)
    let uri: string | undefined
    try {
      if (Platform.OS === 'web') {
        if (!file) throw Error('Image unavailable')
        if (action === 'copy') {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
          setMessage(t('copied'))
        } else if (action !== 'save' && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file] })
        } else {
          const url = URL.createObjectURL(file)
          const anchor = document.createElement('a')
          anchor.href = url
          anchor.download = file.name
          anchor.click()
          setTimeout(() => URL.revokeObjectURL(url), 3000)
          setMessage(action === 'save' ? t('downloaded') : format('attach',{app:action==='kakao'?'KakaoTalk':'Instagram'}))
        }
      } else if (action === 'copy') {
        await Clipboard.setImageAsync(await capture('base64'))
        setMessage(t('copied'))
      } else {
        uri = await capture('tmpfile')
        if (action === 'save') {
          await saveToLibraryAsync(uri)
          setMessage(t('saved'))
        } else if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: action === 'kakao' ? t('shareKakao') : t('shareInstagram') })
        } else throw Error('Sharing unavailable')
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setMessage(t('error'))
    } finally {
      if (uri) releaseCapture(uri)
      setBusy(false)
    }
  }
  async function link() {
    try {
      const origin = process.env.EXPO_PUBLIC_SHARE_ORIGIN?.replace(/\/$/, '')
      const url = origin
        ? `${origin}/wish/${wish.id}`
        : Linking.createURL(`wish/${wish.id}`, { scheme: 'wishlock' })
      if (Platform.OS === 'web') await navigator.clipboard.writeText(url)
      else await Share.share({ message: url })
      if (Platform.OS === 'web') setMessage(t('saved'))
    } catch {
      setMessage(t('error'))
    }
  }
  return (
    <View style={s.section}>
      <View style={s.wrap}>
        <Chip label="9:16" selected={story} onPress={() => setStory(true)} />
        <Chip label="1:1" selected={!story} onPress={() => setStory(false)} />
        {!!memo && <Chip label={showMemo ? t('hideMemo') : t('showMemo')} selected={showMemo} onPress={() => setShowMemo(!showMemo)} />}
      </View>
      <View
        ref={card}
        collapsable={false}
        style={{
          width: cardWidth,
          height: cardWidth * (story ? 16 / 9 : 1),
          alignSelf: 'center',
          backgroundColor: '#22344B',
          overflow: 'hidden',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 18,
        }}
      >
        <NewYearBackdrop />
        <Text style={[s.eyebrow, { color: '#F6CF94', marginBottom: 7 }]}>Wish Town</Text>
        <Text style={[s.title, { color: '#FFEAC6', fontSize: story ? 65 : 53, lineHeight: story ? 72 : 57 }]}>2027</Text>
        <Text style={[s.h2, { color: '#FFF1D7', marginBottom: story ? 19 : 9 }]}>{t('newYearWish')}</Text>
        <View style={{ maxWidth: '100%', minWidth: '62%', paddingHorizontal: 13, paddingVertical: 8, borderRadius: 15, backgroundColor: '#FFF0D8', alignItems: 'center' }}>
          <Text style={[s.body, { textAlign: 'center', fontSize: 18 }]}>{wish.title}</Text>
          {showMemo && !!memo && (
            <View style={{ alignItems: 'center', marginTop: 5 }}>
              <Text style={s.muted}>{t('memo')}</Text>
              <Text numberOfLines={story ? 7 : 3} style={[s.muted, { color: theme.ink, textAlign: 'center' }]}>{memo}</Text>
            </View>
          )}
        </View>
      </View>
      <View style={s.wrap}>
        <Button secondary label={t('copyImage')} disabled={busy || (Platform.OS === 'web' && !file)} onPress={() => void image('copy')} />
        <Button secondary label={t('shareKakao')} disabled={busy || (Platform.OS === 'web' && !file)} onPress={() => void image('kakao')} />
        <Button secondary label={t('shareInstagram')} disabled={busy || (Platform.OS === 'web' && !file)} onPress={() => void image('instagram')} />
        <Button secondary label={t('saveImage')} disabled={busy || (Platform.OS === 'web' && !file)} onPress={() => void image('save')} />
      </View>
      <Text style={s.muted}>{t('shareHint')}</Text>
      {wish.visibility !== 'private' && wish.expiresAt > new Date().toISOString() && (
        <Button secondary label={t('shareLink')} onPress={() => void link()} />
      )}
      {message && (
        <Text accessibilityLiveRegion="polite" style={s.muted}>
          {message}
        </Text>
      )}
    </View>
  )
}

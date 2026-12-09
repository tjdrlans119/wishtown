import { t as text } from './strings'
import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { theme as t } from './theme'
export const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.bg },
  content: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 44,
    gap: 20,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  title: { fontFamily: t.serif, color: t.ink, fontSize: 33, lineHeight: 44, letterSpacing: -0.65 },
  h2: { fontFamily: t.serif, color: t.ink, fontSize: 25, lineHeight: 33 },
  body: { fontFamily: t.rounded, color: t.ink, fontSize: 15, lineHeight: 23 },
  muted: { fontFamily: t.rounded, color: t.muted, fontSize: 13, lineHeight: 20 },
  eyebrow: { fontFamily: t.rounded, color: t.action, fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  split: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: {
    backgroundColor: t.surface,
    borderColor: t.line,
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
  },
  panel: {
    backgroundColor: t.white,
    borderColor: t.line,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  section: { gap: 12 },
  button: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: t.action,
  },
  outline: { backgroundColor: t.white, borderColor: t.line, borderWidth: 1 },
  buttonText: { fontFamily: t.rounded, color: t.white, fontSize: 16, textAlign: 'center', lineHeight: 19 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    minHeight: 42,
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: t.line,
    backgroundColor: t.white,
  },
  picked: { backgroundColor: '#F4E5DC', borderColor: t.accent },
  input: {
    borderWidth: 1,
    borderColor: t.line,
    borderRadius: 12,
    padding: 13,
    minHeight: 48,
    backgroundColor: t.white,
    color: t.ink,
    fontSize: 16,
    fontFamily: t.rounded,
  },
  center: { alignItems: 'center', justifyContent: 'center' },
})
export function Page({ children, back = false }: { children: ReactNode; back?: boolean }) {
  return (
    <SafeAreaView style={s.root} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {back && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={text('back')}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
          >
            <Text style={s.eyebrow}>‹ {text('back')}</Text>
          </Pressable>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}
export function Button({
  label,
  onPress,
  secondary = false,
  busy = false,
  disabled = false,
}: {
  label: string
  onPress: () => void
  secondary?: boolean
  busy?: boolean
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy || disabled, busy }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        secondary && s.outline,
        { opacity: busy || disabled ? 0.5 : pressed ? 0.76 : 1 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={secondary ? t.action : t.white} />
      ) : (
        <Text style={[s.buttonText, secondary && { color: t.ink }]}>{label}</Text>
      )}
    </Pressable>
  )
}
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string
  selected: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.chip, selected && s.picked]}
    >
      <Text style={[s.muted, selected && { color: t.action, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  )
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.muted}>
        {label}
        {props.maxLength ? `  ${props.value?.length ?? 0}/${props.maxLength}` : ''}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={t.muted}
        style={[s.input, props.multiline && { minHeight: 92, textAlignVertical: 'top' }, props.style]}
      />
    </View>
  )
}
export function Feedback({
  loading,
  error,
  retry,
}: {
  loading?: boolean
  error?: boolean
  retry?: () => void
}) {
  if (loading)
    return (
      <View style={s.row}>
        <ActivityIndicator color="#A34637" />
        <Text style={s.muted}>{text('loading')}</Text>
      </View>
    )
  if (error)
    return retry ? (
      <Button secondary label={text('error')} onPress={retry} />
    ) : (
      <Text accessibilityRole="alert" style={s.body}>
        {text('error')}
      </Text>
    )
  return null
}

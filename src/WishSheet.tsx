import { t } from './strings'
import type { ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated'
import { theme } from './theme'
import { s } from './ui'

export function WishSheet({
  children,
  expanded = false,
  onClose,
  closeDisabled = false,
}: {
  children: ReactNode
  expanded?: boolean
  onClose: () => void
  closeDisabled?: boolean
}) {
  const { height, width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const wide = width >= 620
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { justifyContent: wide ? 'center' : 'flex-end' }]}
    >
      <Pressable
        accessible={false}
        style={StyleSheet.absoluteFill}
        disabled={closeDisabled}
        onPress={onClose}
      />
      <Animated.View
        entering={FadeInDown.duration(220).reduceMotion(ReduceMotion.System)}
        accessibilityViewIsModal
        style={[
          styles.sheet,
          {
            maxHeight: Math.max(155, (height - insets.top) * (expanded ? 0.87 : 0.65)),
            width: wide ? '88%' : '100%',
            borderBottomLeftRadius: wide ? 26 : 0,
            borderBottomRightRadius: wide ? 26 : 0,
            paddingBottom: wide ? 8 : Math.max(insets.bottom, 12),
          },
        ]}
      >
        <View style={styles.header}>
          <View accessibilityElementsHidden style={styles.handle} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('close')}
            disabled={closeDisabled}
            onPress={onClose}
            style={styles.close}
          >
            <Text style={[s.muted, { fontSize: 22, lineHeight: 22 }]}>×</Text>
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  )
}
const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(45,35,28,0.37)' },
  sheet: {
    maxWidth: 480,
    backgroundColor: theme.bg,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
    borderColor: theme.line,
    borderWidth: 1,
  },
  header: { height: 44, alignItems: 'center', paddingTop: 11 },
  handle: { width: 31, height: 3, borderRadius: 5, backgroundColor: theme.line },
  close: {
    position: 'absolute',
    right: 12,
    top: 4,
    width: 38,
    height: 38,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: 20, paddingTop: 1, paddingBottom: 14, gap: 13 },
})

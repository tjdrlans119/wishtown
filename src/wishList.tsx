import { t } from './strings'
import { landmarkName } from './cities'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { type Wish } from './data'
import { Balloon } from './balloons'
import { s } from './ui'
export function WishItem({ wish, tile = false }: { wish: Wish; tile?: boolean }) {
  const open = (menu = false) =>
    router.push({ pathname: '/wish/[id]', params: { id: wish.id, ...(menu ? { menu: 'yes' } : {}) } })
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => open()}
      style={({ pressed }) => [
        s.panel,
        tile ? { width: '48%', flexGrow: 1, maxWidth: '49%', alignItems: 'center', minHeight: 150 } : s.row,
        { opacity: pressed ? 0.75 : 1 },
      ]}
    >
      {tile && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('report')}
          hitSlop={6}
          style={{ position: 'absolute', top: 1, right: 3, padding: 6, zIndex: 1 }}
          onPress={(event) => {
            event.stopPropagation()
            open(true)
          }}
        >
          <Text style={s.body}>···</Text>
        </Pressable>
      )}
      <Balloon color={wish.balloonColor} size={tile ? 55 : 45} />
      <View style={tile ? { gap: 4, alignItems: 'center' } : { flex: 1, gap: 4 }}>
        <Text numberOfLines={tile ? 2 : 3} style={[s.body, tile && { textAlign: 'center' }]}>
          {wish.title}
        </Text>
        <Text style={s.muted}>
          {tile
            ? `✧  ${wish.luck}`
            : `${landmarkName(wish.code)} · ${t(wish.achievedAt ? 'achieved' : wish.expiresAt <= new Date().toISOString() ? 'expired' : 'active')}`}
        </Text>
      </View>
    </Pressable>
  )
}

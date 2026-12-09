import { Text, View } from 'react-native'

export function NewYearBackdrop() {
  return (
    <View pointerEvents="none" aria-hidden style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#22344B' }}>
        <View style={{ position: 'absolute', top: -38, right: -32, width: 133, height: 133, borderRadius: 67, backgroundColor: '#EAB67D' }} />
        <View style={{ position: 'absolute', bottom: -100, left: -60, width: '117%', height: 154, borderRadius: 100, backgroundColor: '#425B60' }} />
        <View style={{ position: 'absolute', bottom: -105, right: -74, width: '100%', height: 151, borderRadius: 100, backgroundColor: '#AD665F' }} />
        <View style={{ position: 'absolute', top: 9, bottom: 9, left: 9, right: 9, borderWidth: 1, borderColor: '#CCAA7A', borderRadius: 12 }} />
        {([
          ['✦', '9%', '13%', 22], ['✧', '16%', '29%', 15], ['✦', '78%', '24%', 15],
          ['✧', '83%', '62%', 23], ['✦', '7%', '73%', 17], ['✧', '18%', '84%', 14],
          ['✦', '70%', '85%', 15], ['·', '29%', '11%', 16], ['·', '92%', '42%', 16],
        ] as const).map(([star, left, top, size]) => (
          <Text key={left} style={{ position: 'absolute', left, top, color: '#F8D9A4', fontSize: size }}>{star}</Text>
        ))}
    </View>
  )
}

import { t } from './strings'
import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import Svg, { Circle, Path, Ellipse } from 'react-native-svg'
import { musicCredit } from './constants/legal'
import { usePrefs } from './session'
import { Button, s } from './ui'

export function MusicSettings({ showCredits = false }: { showCredits?: boolean }) {
  const enabled = usePrefs((p) => p.worldMusic)
  const effects = usePrefs((p) => p.ritualSound)
  const [linkError, setLinkError] = useState(false)
  return (
    <View style={s.section}>
      <View style={{flexDirection:'row', gap:8}}>
        {([
          ['bgm', 'worldMusic', enabled],
          ['ritualSound', 'ritualSound', effects],
        ] as const).map(([label, key, value]) => (
          <Pressable key={key} accessibilityRole="switch" accessibilityLabel={t(label)}
            accessibilityState={{checked:value}} onPress={()=>usePrefs.setState({[key]:!value})}
            style={({pressed})=>({flex:1, minHeight:66, flexDirection:'row', alignItems:'center',
              paddingHorizontal:9, gap:6, borderRadius:20, borderWidth:1,
              borderColor:value ? (key==='worldMusic'?'#D5BD97':'#B7CAB4') : '#DCD4C7',
              backgroundColor:value ? (key==='worldMusic'?'#F6EBD5':'#E7EEE2') : '#F1EEE8',
              transform:[{scale:pressed ? 0.97 : 1}]})}>
            <Svg width={34} height={38} viewBox="0 0 36 40" aria-hidden>
              {key==='worldMusic' ? <>
                <Path d="M3 22q3 2 6 1-1-14 9-14 10 0 11 12l4 2-5 2q-4 9-16 7-8-2-9-10Z"
                  fill={value?'#EAC48A':'#D2C8B7'} stroke="#816955" strokeWidth="1.4"/>
                <Path d="M10 21q4 7 10 1M15 32v3m5-3v3" fill="none" stroke="#9B7856" strokeLinecap="round"/>
                <Path d="M24 6V3l5-1v3" stroke="#927858" fill="none"/><Circle cx="23" cy="6.5" r="1.7" fill="#927858"/>
              </> : <>
                <Circle cx="18" cy="8" r="3" fill="#E6D8B5" stroke="#6F8270"/>
                <Circle cx="18" cy="30" r="3.4" fill="#DAB17C" stroke="#897450"/>
                <Path d="M5 28q4-3 4-10 0-9 9-9t9 9q0 7 4 10-13 4-26 0Z"
                  fill={value?'#ABC6A9':'#CDC9BD'} stroke="#657661" strokeWidth="1.4"/>
                <Path d="M9 26q9 2 18 0" fill="none" stroke="#E6E8CF"/>
              </>}
              <Circle cx={key==='worldMusic'?24:15} cy="18" r="1.25" fill="#574A3E"/>
              {key==='ritualSound' && <Circle cx="21" cy="18" r="1.25" fill="#574A3E"/>}
              <Ellipse cx={key==='worldMusic'?23:13} cy="21" rx="2" ry="1" fill="#C88875"/>
            </Svg>
            <View style={{flex:1,gap:3}}>
              <Text style={s.body}>{t(label)}</Text>
              <View style={{flexDirection:'row',alignItems:'center',gap:5}}>
                <View style={{width:22,height:13,borderRadius:8,padding:2,alignItems:value?'flex-end':'flex-start',
                  backgroundColor:value?(key==='worldMusic'?'#A66D49':'#698468'):'#B6AEA0'}}>
                  <View style={{width:9,height:9,borderRadius:5,backgroundColor:'#FFFAED'}}/>
                </View>
                <Text style={[s.muted,{fontSize:11}]}>{value?t('on'):t('off')}</Text>
              </View>
            </View>
          </Pressable>
        ))}
      </View>
      {showCredits && (
        <View style={s.panel}>
          <Text style={s.muted}>{t('musicCredit')}</Text>
          <Text style={s.h2}>{musicCredit.title}</Text>
          <Text style={s.body}>
            {musicCredit.creator} · {t('madeWithSuno')}
          </Text>
          <Button
            secondary
            label={t('sunoOriginal')}
            onPress={() => {
              setLinkError(false)
              void Linking.openURL(musicCredit.url).catch(() => setLinkError(true))
            }}
          />
          {linkError && (
            <Text accessibilityRole="alert" style={s.body}>
              {t('error')}
            </Text>
          )}
        </View>
      )}
    </View>
  )
}

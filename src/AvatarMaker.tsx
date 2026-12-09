import { SafeAreaView } from 'react-native-safe-area-context'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import { Button, Chip, Field, s } from './ui'
import { theme } from './theme'
import { t } from './strings'
import {
  accessories,
  animals,
  ears,
  eyes,
  blushes,
  blushColors,
  furColors,
  heldItems,
  defaultEar,
  randomName,
  validName,
  type Avatar,
} from './worldModel'

export function AvatarArt({ avatar, size = 58 }: { avatar: Avatar; size?: number }) {
  const fill = furColors[avatar.animal]
  const ear = avatar.ear ?? defaultEar(avatar.animal)
  const eye = avatar.eye ?? 'dotEyes'
  const blush = blushColors[avatar.blush ?? 'pinkBlush']
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <Ellipse cx="32" cy="59" rx="19" ry="3" fill="#786856" opacity=".18" />
      <Path d="M21 54q-8-14 9-20 17-5 19 18-9 7-28 2Z" fill={fill} stroke="#694F43" strokeWidth="1.5" />
      <Path
        d={
          {
            long: 'M20 29Q9 6 18 5q8-1 10 17l7-1Q35 1 43 5q8 4 1 23Z',
            pointed: 'M15 31 13 10l15 11 10-1 13-10-2 22Z',
            round: 'M15 31C3 24 8 8 19 13q7 2 8 9h10q2-8 9-9c11-5 15 11 3 18Z',
            floppy: 'M17 31Q4 39 6 25t14-10q7 1 7 9h10q0-9 7-9 14 0 14 10t-11 6Z',
            tinyEars: 'M16 27q-5-10 3-11t8 7h10q1-8 8-7t3 11Z',
            heartEars: 'M12 23q-7-8-1-12 4-2 7 2 6-4 10 1t-8 14Zm25-1q-4-6 2-10 3-2 7 2 6-4 10 1t-10 13Z',
            antennae: 'M20 25 16 11a4 4 0 1 1 5-1l5 13h12l5-13a4 4 0 1 1 5 1l-4 14Z',
          }[ear]
        }
        fill={avatar.animal === 'panda' ? '#514844' : fill}
        stroke="#694F43"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <Ellipse cx="32" cy="33" rx="19" ry="14" fill={fill} stroke="#694F43" strokeWidth="1.5" />
      <Path d="M19 37q12-8 26 0-1 8-13 9-11 0-13-9Z" fill="#FFEEE0" />
      <Ellipse cx="20" cy="37" rx="4" ry="2" fill={blush} />
      <Ellipse cx="44" cy="37" rx="4" ry="2" fill={blush} />
      <Circle cx="32" cy="38" r="1.3" fill="#3D3129" />
      {eye === 'starEyes' ? (
        <Path
          d="M25 26l1.5 4 4 .5-3 2.5 1 4-3.5-2-3.5 2 1-4-3-2.5 4-.5ZM39 26l1.5 4 4 .5-3 2.5 1 4-3.5-2-3.5 2 1-4-3-2.5 4-.5Z"
          fill="#755838"
        />
      ) : eye === 'sleepyEyes' ? (
        <Path d="M22 33q3 3 6 0m8 0q3 3 6 0" stroke="#3D3129" strokeWidth={1.5} fill="none" />
      ) : eye === 'winkEyes' ? (
        <G fill="#3D3129">
          <Circle cx="25" cy="32" r="1.6" />
          <Path d="M36 33q3-4 6 0" stroke="#3D3129" fill="none" />
        </G>
      ) : eye === 'lineEyes' ? (
        <Path d="M22 32h6m8 0h6" stroke="#3D3129" strokeWidth={1.7} strokeLinecap="round" />
      ) : (
        <G fill="#3D3129">
          <Circle cx="25" cy="32" r="1.6" />
          <Circle cx="39" cy="32" r="1.6" />
        </G>
      )}
      {(eye === 'glasses' || eye === 'sunglasses') && (
        <G stroke="#59433A" strokeWidth={1.2} fill={eye === 'sunglasses' ? '#59433A' : 'none'}>
          <Circle cx="25" cy="32" r="4.5" />
          <Circle cx="39" cy="32" r="4.5" />
          <Path d="M29.5 32h5" />
        </G>
      )}
      {avatar.accessory === 'leaf' && (
        <Path d="M31 23q-5-11 8-13-1 10-8 13Z" fill="#829273" stroke="#62745B" />
      )}
      {avatar.accessory === 'flowerPin' && (
        <>
          <Circle cx="44" cy="22" r="4.6" fill="#F3A7B9" />
          <Circle cx="44" cy="22" r="1.6" fill="#FFE5A0" />
        </>
      )}
      {avatar.accessory === 'starPin' && (
        <Path d="M44 16l2 4 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z" fill="#E6AC57" />
      )}
      {avatar.accessory === 'crown' && (
        <Path d="M24 23l-2-10 7 4 3-7 3 7 7-4-2 10Z" fill="#E6AC57" stroke="#A7753E" />
      )}
      {avatar.accessory === 'beret' && (
        <Ellipse cx="31" cy="17" rx="11" ry="4.2" fill="#A46C85" rotation="-12" origin="31,17" />
      )}
      {avatar.accessory === 'ribbon' && <Path d="M35 49l-7-4v9l7-4 7 4v-9Z" fill="#A64F46" />}
      {avatar.held && <HeldArt item={avatar.held} />}
    </Svg>
  )
}
function HeldArt({ item }: { item: NonNullable<Avatar['held']> }) {
  const artwork = {
    handbag: (
      <>
        <Path d="M10 47q0-9 7-9t6 9" fill="none" stroke="#825C4A" strokeWidth={1.7} />
        <Path d="M8 45h17l2 10H6Z" fill="#B77A68" stroke="#825C4A" />
      </>
    ),
    partyBalloon: (
      <>
        <Path d="M10 35q-2 6 4 14" stroke="#825C4A" fill="none" />
        <Ellipse cx="10" cy="27" rx="6.8" ry="8.8" fill="#BD9DDC" stroke="#88648D" />
      </>
    ),
    candy: (
      <>
        <Path d="M14 46l-4 9" stroke="#966B53" strokeWidth={1.8} />
        <Circle cx="16" cy="42" r="6" fill="#ECA6BB" />
        <Path d="M13 42q3-5 6 0-2 4-5 2" fill="none" stroke="#FFF3DD" />
      </>
    ),
    chocolate: (
      <>
        <Path d="M8 40h12v16H8Z" fill="#8F5E48" />
        <Path d="M8 48h12v8H8Z" fill="#B895D1" />
        <Path d="M14 41v6m-6-3h12" stroke="#C18E72" />
      </>
    ),
    bouquet: (
      <>
        <Path d="M8 44l7 12 8-12Z" fill="#D4AA87" />
        <Circle cx="10" cy="42" r="4" fill="#ECA5B4" />
        <Circle cx="18" cy="40" r="4" fill="#F3CE86" />
        <Circle cx="21" cy="45" r="3" fill="#B6A1D1" />
      </>
    ),
    teddy: (
      <>
        <Circle cx="9" cy="43" r="3" fill="#B58164" />
        <Circle cx="19" cy="43" r="3" fill="#B58164" />
        <Ellipse cx="14" cy="52" rx="6" ry="5" fill="#CA9373" />
        <Circle cx="14" cy="46" r="6" fill="#D29D7D" />
        <Circle cx="12" cy="46" r=".8" fill="#614337" />
        <Circle cx="16" cy="46" r=".8" fill="#614337" />
      </>
    ),
    lantern: (
      <>
        <Path d="M11 43q0-5 3-5t3 5" fill="none" stroke="#8A684F" />
        <Path d="M10 43h8l2 10H8Z" fill="#F8D486" stroke="#8A684F" />
        <Path d="M12 45v6m4-6v6" stroke="#D29C59" />
      </>
    ),
  }
  return <G>{artwork[item]}</G>
}

export function AvatarMaker({
  initial,
  onBack,
  onSave,
}: {
  onBack?: () => void
  initial?: Avatar | null
  onSave: (avatar: Avatar) => void
}) {
  const [avatar, setAvatar] = useState<Avatar>(() =>
    initial
      ? { ...initial, animal: initial.animal === 'fox' ? 'dog' : initial.animal }
      : { name: randomName(), animal: 'cat', accessory: 'none', held: 'handbag' },
  )
  const [error, setError] = useState(false)
  const patch = (rest: Partial<Avatar>) => {
    setAvatar((a) => ({ ...a, ...rest }))
    setError(false)
  }
  return (
    <SafeAreaView style={s.root} edges={['top', 'left', 'right', 'bottom']}>
      <View style={[s.content, { paddingTop: 8, paddingBottom: 10, gap: 7 }]}>
        {onBack && <Button secondary label={t('menuBack')} onPress={onBack} />}
        <View style={[s.center, { gap: 2, paddingTop: 4 }]}>
          <Text style={[s.eyebrow, { letterSpacing: 3 }]}>Wish Town</Text>
          <Text style={[s.title, { textAlign: 'center' }]}>{t('avatarTitle')}</Text>
        </View>
        <View style={{ alignItems: 'center', justifyContent: 'center', height: 132 }}>
          <View
            style={{
              position: 'absolute',
              width: 130,
              height: 130,
              borderRadius: 108,
              backgroundColor: '#EAE7D9',
              borderWidth: 1,
              borderColor: '#DFDCCB',
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 112,
              height: 112,
              borderRadius: 96,
              backgroundColor: '#F1EDE1',
              borderWidth: 1,
              borderColor: '#E5DFCF',
            }}
          />
          <View testID="wish-avatar-preview" style={{ position: 'relative', zIndex: 2 }}>
            <AvatarArt avatar={avatar} size={116} />
          </View>
          <View
            pointerEvents="none"
            style={{ position: 'absolute', marginLeft: 103, marginTop: -72, zIndex: 3 }}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path d="M12 1q1 9 10 11-9 1-10 11-1-9-10-11 9-1 10-11Z" fill="#C9A25D" />
            </Svg>
          </View>
        </View>
        <View style={{ gap: 9, maxWidth: 400, width: '100%', alignSelf: 'center' }}>
          <Field
            label={t('avatarName')}
            value={avatar.name}
            onChangeText={(name) => patch({ name })}
            autoCorrect={false}
          />
          <View style={[s.wrap, { justifyContent: 'center' }]}>
            <Chip
              label={t('dice')}
              selected={false}
              onPress={() => patch({ name: randomName(avatar.name) })}
            />
          </View>
        </View>
        {error && (
          <Text accessibilityRole="alert" style={s.body}>
            {t('nameInvalid')}
          </Text>
        )}
      </View>
      <ScrollView
        testID="wish-customization-options"
        style={{ flex: 1 }}
        contentContainerStyle={[s.content, { paddingTop: 9, gap: 12 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.h2}>{t('animalLabel')}</Text>
        <View style={[s.wrap, { justifyContent: 'center', gap: 9 }]}>
          {animals.map((animal) => (
            <Pressable
              key={animal}
              accessibilityRole="button"
              accessibilityLabel={t(animal)}
              accessibilityState={{ selected: avatar.animal === animal }}
              onPress={() => patch({ animal, ear: undefined })}
              style={[
                s.center,
                {
                  width: 63,
                  height: 63,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: avatar.animal === animal ? '#A77661' : theme.line,
                  backgroundColor: avatar.animal === animal ? '#EDDDCC' : '#FEFAF1',
                },
              ]}
            >
              <AvatarArt
                avatar={{ ...avatar, animal, ear: undefined, accessory: 'none', held: undefined }}
                size={43}
              />
            </Pressable>
          ))}
        </View>
        <Text style={s.h2}>{t('earsLabel')}</Text>
        <View style={s.wrap}>
          {ears.map((ear) => (
            <Chip
              key={ear}
              label={t(ear)}
              selected={(avatar.ear ?? defaultEar(avatar.animal)) === ear}
              onPress={() => patch({ ear })}
            />
          ))}
        </View>
        <Text style={s.h2}>{t('eyesLabel')}</Text>
        <View style={s.wrap}>
          {eyes.map((eye) => (
            <Chip
              key={eye}
              label={t(eye)}
              selected={(avatar.eye ?? 'dotEyes') === eye}
              onPress={() => patch({ eye })}
            />
          ))}
        </View>
        <Text style={s.h2}>{t('blushLabel')}</Text>
        <View style={s.wrap}>
          {blushes.map((blush) => (
            <Chip
              key={blush}
              label={t(blush)}
              selected={(avatar.blush ?? 'pinkBlush') === blush}
              onPress={() => patch({ blush })}
            />
          ))}
        </View>
        <Text style={s.h2}>{t('accessoryLabel')}</Text>
        <View style={s.wrap}>
          {accessories.map((accessory) => (
            <Chip
              key={accessory}
              label={t(accessory)}
              selected={avatar.accessory === accessory}
              onPress={() => patch({ accessory })}
            />
          ))}
        </View>
        <Text style={s.h2}>{t('heldLabel')}</Text>
        <View style={s.wrap}>
          {heldItems.map((held) => (
            <Chip
              key={held}
              label={t(held)}
              selected={avatar.held === held}
              onPress={() => patch({ held })}
            />
          ))}
        </View>
        <Button
          label={t('enterWorld')}
          onPress={() => {
            const name = avatar.name.normalize('NFC').trim()
            if (!validName(name)) {
              setError(true)
              return
            }
            onSave({ ...avatar, name })
          }}
        />
      </ScrollView>
    </SafeAreaView>
  )
}

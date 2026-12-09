import { useEffect, useRef } from 'react'
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl'
import { PixelRatio, StyleSheet, View } from 'react-native'
import { WebGLRenderer } from 'three'
import { startScene, startWelcomeScene, type SceneFrame, type WelcomeFrame } from './world3d'

export function WorldCanvas(props: { frame: SceneFrame } | { welcome: WelcomeFrame }) {
  const current = useRef(props)
  const stop = useRef<(() => void) | undefined>(undefined)
  current.current = props
  useEffect(() => () => stop.current?.(), [])
  function connect(gl: ExpoWebGLRenderingContext) {
    stop.current?.()
    const canvas = {
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      addEventListener() {},
      removeEventListener() {},
      setAttribute() {},
      style: {},
    } as unknown as HTMLCanvasElement
    const renderer = new WebGLRenderer({ canvas, context: gl })
    renderer.setPixelRatio(PixelRatio.get())
    const present = () => gl.endFrameEXP()
    stop.current =
      'welcome' in props
        ? startWelcomeScene(renderer, () => (current.current as { welcome: WelcomeFrame }).welcome, present)
        : startScene(renderer, () => (current.current as { frame: SceneFrame }).frame, present)
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <GLView style={{ flex: 1 }} onContextCreate={connect} />
    </View>
  )
}

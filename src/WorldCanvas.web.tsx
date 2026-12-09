import { useEffect, useRef, useState } from 'react'
import { WebGLRenderer } from 'three'
import { startScene, startWelcomeScene, type SceneFrame, type WelcomeFrame } from './world3d'

export function WorldCanvas(props: { frame: SceneFrame } | { welcome: WelcomeFrame }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const current = useRef(props)
  current.current = props
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const element = canvas.current
    if (!element) return
    try {
      const renderer = new WebGLRenderer({ canvas: element, antialias: true, powerPreference: 'default' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
      return 'welcome' in props
        ? startWelcomeScene(
            renderer,
            () => (current.current as { welcome: WelcomeFrame }).welcome,
            () => {},
          )
        : startScene(
            renderer,
            () => (current.current as { frame: SceneFrame }).frame,
            () => {},
          )
    } catch {
      setFailed(true)
    }
  }, [])
  return failed ? (
    <div role="status" style={{ position: 'absolute', top: '27%', left: 16, color: '#5c5148' }}>
      WebGL · 3D unavailable
    </div>
  ) : (
    <canvas
      ref={canvas}
      aria-hidden
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    />
  )
}

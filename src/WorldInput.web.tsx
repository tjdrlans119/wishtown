import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { neutral, stick, type InputProps } from './worldInputTypes'

const keys: Record<string, string> = {
  w: 'up',
  a: 'left',
  s: 'down',
  d: 'right',
  arrowup: 'up',
  arrowleft: 'left',
  arrowdown: 'down',
  arrowright: 'right',
}
export function WorldInput({ onTap, onDirection, disabled, label }: InputProps) {
  const current = useRef({ onDirection, disabled })
  current.current = { onDirection, disabled }
  const [knob, setKnob] = useState(neutral)
  const active = useRef<number | null>(null)
  const held = useRef(new Set<string>())
  const start = useRef({ x: 0, y: 0 })
  const pad = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function send() {
      if (current.current.disabled) return
      const directions = new Set([...held.current].map((k) => keys[k]))
      const x = Number(directions.has('right')) - Number(directions.has('left'))
      const y = Number(directions.has('down')) - Number(directions.has('up'))
      const divisor = Math.max(1, Math.hypot(x, y))
      current.current.onDirection({ x: x / divisor, y: y / divisor })
    }
    function keyEvent(e: KeyboardEvent) {
      const k = e.key.toLowerCase()
      if (
        !keys[k] ||
        current.current.disabled ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement | null)?.tagName ?? '')
      )
        return
      e.preventDefault()
      if (e.type === 'keydown') held.current.add(k)
      else held.current.delete(k)
      send()
    }
    function clear() {
      held.current.clear()
      current.current.onDirection(neutral)
      setKnob(neutral)
      active.current = null
    }
    window.addEventListener('keydown', keyEvent)
    window.addEventListener('keyup', keyEvent)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', keyEvent)
      window.removeEventListener('keyup', keyEvent)
      window.removeEventListener('blur', clear)
      current.current.onDirection(neutral)
    }
  }, [])
  useEffect(() => {
    if (disabled) {
      held.current.clear()
      active.current = null
      setKnob(neutral)
      current.current.onDirection(neutral)
    }
  }, [disabled])
  function update(e: PointerEvent<HTMLDivElement>) {
    const rect = pad.current?.getBoundingClientRect()
    if (!rect) return
    const dir = stick(e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2)
    setKnob(dir)
    onDirection(dir)
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (active.current !== e.pointerId) return
    active.current = null
    setKnob(neutral)
    onDirection(neutral)
  }
  return (
    <>
      <div
        ref={field}
        data-testid="world-ground"
        aria-hidden
        style={{ position: 'absolute', inset: 0, touchAction: 'none', cursor: 'crosshair' }}
        onPointerDown={(e) => {
          if (disabled) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={(e) => {
          if (
            disabled ||
            !field.current ||
            Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 20
          )
            return
          const r = field.current.getBoundingClientRect()
          onTap({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height })
        }}
      />
      <div
        ref={pad}
        role="group"
        aria-label={label}
        data-testid="world-joystick"
        onPointerDown={(e) => {
          if (disabled || active.current !== null) return
          e.currentTarget.setPointerCapture(e.pointerId)
          active.current = e.pointerId
          update(e)
        }}
        onPointerMove={(e) => {
          if (active.current === e.pointerId) update(e)
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        style={{
          position: 'absolute',
          left: 18,
          bottom: 'max(92px, calc(env(safe-area-inset-bottom) + 72px))',
          width: 94,
          height: 94,
          borderRadius: 50,
          border: '1px solid #ae9278aa',
          background: '#f8efdcbd',
          touchAction: 'none',
          userSelect: 'none',
          display: 'grid',
          placeItems: 'center',
          zIndex: 4,
        }}
      >
        <span aria-hidden style={{ position: 'absolute', top: 4, color: '#826450', fontSize: 12 }}>
          ↑
        </span>
        <span aria-hidden style={{ position: 'absolute', bottom: 4, color: '#826450', fontSize: 12 }}>
          ↓
        </span>
        <span aria-hidden style={{ position: 'absolute', left: 5, color: '#826450', fontSize: 12 }}>
          ←
        </span>
        <span aria-hidden style={{ position: 'absolute', right: 5, color: '#826450', fontSize: 12 }}>
          →
        </span>
        <span
          aria-hidden
          style={{
            width: 33,
            height: 33,
            borderRadius: 30,
            background: '#a9745a',
            border: '2px solid #fff0d8',
            pointerEvents: 'none',
            boxShadow: '0 2px 5px #815b4740',
            transform: `translate(${knob.x * 24}px,${knob.y * 24}px)`,
          }}
        />
      </div>
    </>
  )
}

'use client'
import { useState } from 'react'
export default function Copy({ value }) {
  const [label, set] = useState('Copy')
  return (
    <div className="row">
      <code>{value}</code>
      <button
        type="button"
        aria-live="polite"
        className="outlineBtn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            set('Copied')
          } catch {
            set('Select and copy manually')
          }
        }}
      >
        {label}
      </button>
    </div>
  )
}

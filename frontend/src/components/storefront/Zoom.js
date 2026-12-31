'use client'
import { useState } from 'react'
import Image from 'next/image'
export default function Zoom({ images, title }) {
  const [index, set] = useState(0),
    [zoom, toggle] = useState(false)
  if (!images.length) return <p>Image unavailable</p>
  return (
    <div>
      <button
        className="frame overflow-hidden w-full"
        aria-label="Zoom artwork"
        aria-pressed={zoom}
        onClick={() => toggle(!zoom)}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          e.currentTarget.firstChild.style.transformOrigin =
            ((e.clientX - rect.left) / rect.width) * 100 +
            '% ' +
            ((e.clientY - rect.top) / rect.height) * 100 +
            '%'
        }}
        onPointerLeave={() => toggle(false)}
      >
        <Image
          style={{ transform: zoom ? 'scale(2)' : 'none' }}
          width={800}
          height={800}
          src={images[index]}
          alt={title}
          priority
        />
      </button>
      <div className="flex my-4 gap-3 overflow-auto">
        {images.map((image, i) => (
          <button
            key={image}
            onClick={() => set(i)}
            aria-pressed={index === i}
            className="aria-pressed:border-race border-2 border-transparent"
          >
            <Image src={image} width={72} height={72} alt={title + ' view ' + (i + 1)} />
          </button>
        ))}
      </div>
    </div>
  )
}

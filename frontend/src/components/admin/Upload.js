'use client'
import { useState, useRef, useEffect } from 'react'

function Photo({ index, required }) {
  const [source, set] = useState(''),
    [zoom, scale] = useState(1),
    [x, pan] = useState(50),
    [y, tilt] = useState(50)
  const input = useRef(),
    canvas = useRef(),
    image = useRef()
  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source)
    },
    [source],
  )
  function draw() {
    const img = image.current
    if (!img?.naturalWidth || !canvas.current) return
    const size = Math.min(img.naturalWidth, img.naturalHeight) / zoom
    const c = canvas.current
    c.width = c.height = Math.min(1500, Math.round(size))
    c.getContext('2d').drawImage(
      img,
      ((img.naturalWidth - size) * x) / 100,
      ((img.naturalHeight - size) * y) / 100,
      size,
      size,
      0,
      0,
      c.width,
      c.height,
    )
  }
  useEffect(draw, [zoom, x, y])
  function save() {
    canvas.current.toBlob((blob) => {
      if (!blob) return
      const dt = new DataTransfer()
      dt.items.add(new File([blob], 'crop.png', { type: 'image/png' }))
      input.current.files = dt.files
      set(URL.createObjectURL(blob))
      scale(1)
      pan(50)
      tilt(50)
    })
  }
  return (
    <div className="stack">
      <label>
        Image {index + 1}
        <input
          ref={input}
          required={required}
          name="images"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => set(e.target.files.length ? URL.createObjectURL(e.target.files[0]) : '')}
        />
      </label>
      {source && (
        <>
          <img hidden ref={image} src={source} alt="" onLoad={draw} />
          <canvas ref={canvas} className="w-full" />
          {[
            [zoom, scale, 'Zoom', 1, 4],
            [x, pan, 'Horizontal', 0, 100],
            [y, tilt, 'Vertical', 0, 100],
          ].map(([value, change, title, min, max]) => (
            <label key={title}>
              {title}
              <input
                type="range"
                min={min}
                max={max}
                step=".1"
                value={value}
                onChange={(e) => change(+e.target.value)}
              />
            </label>
          ))}
          <button className="outlineBtn" type="button" onClick={save}>
            Apply crop
          </button>
        </>
      )}
    </div>
  )
}
export default function Upload({ required }) {
  return (
    <div className="fields">
      {[0, 1, 2, 3].map((i) => (
        <Photo key={i} index={i} required={required && !i} />
      ))}
    </div>
  )
}

'use client'
import { useState } from 'react'
import { request } from './actions'
export default function EditForm({
  children,
  path,
  method = 'POST',
  label = 'Save',
  go,
  upload = false,
}) {
  const [error, fail] = useState(''),
    [busy, set] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    set(true)
    fail('')
    try {
      const result = await request(path, upload ? data : Object.fromEntries(data), method)
      if (result?.view) throw Error(result.data?.message || 'Could not save')
      location.assign(go || location.href)
    } catch (err) {
      fail(err.message)
      set(false)
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      {children}
      <button disabled={busy} className="btn">
        {label}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}

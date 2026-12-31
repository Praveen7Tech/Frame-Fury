'use client'
import { useState } from 'react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { request } from '@/components/shared/actions'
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
  const router = useRouter()
  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    set(true)
    fail('')
    try {
      const result = await request(path, upload ? data : Object.fromEntries(data), method)
      if (result?.view) throw Error(result.data?.message || 'Could not save')
      toast.success(result?.message || 'Changes saved')
      if (go && go !== location.pathname) router.push(go)
      else {
        form.reset()
        router.refresh()
      }
      set(false)
    } catch (err) {
      toast.error(err.message)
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

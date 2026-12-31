'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { request } from '@/components/shared/actions'
const forms = {
  login: ['Sign in', '/login', 'email password'],
  signup: ['Create account', '/signup', 'name email phone password cPassword referalCode'],
  'verify-otp': ['Verify your email', '/verify-otp', 'otp', '/resend-otp'],
  'forget-pass-emailVerify': ['Forgot password', '/forgotPassword', 'email'],
  'forgotPass-otpVerify': [
    'Verify your email',
    '/forgotPassword-otpVerify',
    'otp',
    '/resend-forgot-otp',
  ],
  'reset-password': ['Reset password', '/reset-password', 'newPass confirmPass'],
  'change-password': ['Change password', '/changePassword', 'email'],
  'verify-pass-otp': ['Verify your email', '/verify-pass-otp', 'otp', '/resend-otp'],
  'new-password': ['New password', '/updatePassword', 'newPass confirmPass'],
  'admin-login': ['Admin sign in', '/admin/login', 'email password'],
}
const labels = {
  email: 'Email',
  password: 'Password',
  phone: 'Phone',
  name: 'Full name',
  cPassword: 'Confirm password',
  referalCode: 'Referral code (optional)',
  otp: 'Verification code',
  newPass: 'New password',
  confirmPass: 'Confirm password',
}
export default function Auth({ view: initial, csrf, message }) {
  const [view, go] = useState(initial)
  const [title, path, fields, resend] = forms[view],
    login = view === 'login',
    signup = view === 'signup'
  const [note, notify] = useState(message),
    [seconds, set] = useState(300),
    [busy, wait] = useState(false)
  useEffect(() => {
    if (resend) {
      const id = setInterval(() => set((n) => Math.max(0, n - 1)), 1000)
      return () => clearInterval(id)
    }
  }, [resend])
  async function submit(e) {
    const data = Object.fromEntries(new FormData(e.currentTarget))
    if (
      (data.cPassword && data.password !== data.cPassword) ||
      (data.confirmPass && data.newPass !== data.confirmPass)
    ) {
      e.preventDefault()
      notify('Passwords do not match')
      return
    }
    e.preventDefault()
    wait(true)
    try {
      const result = await request(path, data)
      if (result.view && Object.hasOwn(forms, result.view)) {
        go(result.view)
        notify(result.data.message)
        wait(false)
        return
      }
      location.assign(result.redirectUrl || '/admin')
    } catch (error) {
      notify(error.message)
      wait(false)
    }
  }
  return (
    <div className="split">
      <div className="mx-auto w-full max-w-md panel">
        <p className="kicker">FrameFury</p>
        <h1 className="text-4xl mb-7">{title}</h1>
        {note && <p role="alert">{note}</p>}
        {resend && (
          <p>
            Check your email for a six-digit code. {Math.floor(seconds / 60)}:
            {String(seconds % 60).padStart(2, '0')}
          </p>
        )}
        <form key={view} method="post" action={path} onSubmit={submit} className="stack">
          <input type="hidden" name="_csrf" value={csrf} />
          {fields.split(' ').map((name) => {
            const password = /pass/i.test(name)
            return (
              <label key={name}>
                {labels[name]}
                <input
                  name={name}
                  type={
                    password
                      ? 'password'
                      : name === 'email'
                        ? 'email'
                        : name === 'phone'
                          ? 'tel'
                          : 'text'
                  }
                  autoComplete={
                    password
                      ? signup || name !== 'password'
                        ? 'new-password'
                        : 'current-password'
                      : name === 'otp'
                        ? 'one-time-code'
                        : name
                  }
                  required={name !== 'referalCode'}
                  minLength={password && !login && view !== 'admin-login' ? 8 : undefined}
                  maxLength={name === 'otp' ? 6 : 128}
                  pattern={name === 'phone' ? '[0-9]{10}' : name === 'otp' ? '[0-9]{6}' : undefined}
                />
              </label>
            )
          })}
          <button className="btn" disabled={busy}>
            {resend ? 'Verify' : login || signup || view === 'admin-login' ? title : 'Continue'}
          </button>
        </form>
        {resend && (
          <button
            className="mt-4"
            onClick={async () => {
              try {
                await request(resend)
                set(300)
                notify('Code sent')
              } catch (e) {
                notify(e.message)
              }
            }}
          >
            Resend code
          </button>
        )}
        {login && (
          <Link prefetch={false} className="block mt-4" href="/forgot-password">
            Forgot password?
          </Link>
        )}
        {(login || signup) && (
          <div className="stack mt-5">
            <a className="outlineBtn" href="/auth/google">
              Continue with Google
            </a>
            <Link prefetch={false} className="underline" href={login ? '/signup' : '/login'}>
              {login ? 'Create account' : 'Sign in'}
            </Link>
          </div>
        )}
      </div>
      <img
        src="/assets/imgs/banner/login.webp"
        alt="Framed car artwork"
        className="hidden md:block w-full"
      />
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { errorMessage } from '../lib/api'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [f, setF] = useState({ name: '', email: '', password: '', business_name: '', business_type: 'private', phone: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try { await register(f); navigate('/kyc') } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }

  const input = 'w-full rounded border p-2'
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-3 rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Register your business</h1>
        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <input className={input} placeholder="Your full name" value={f.name} onChange={set('name')} required />
        <input className={input} type="email" placeholder="Email" value={f.email} onChange={set('email')} required />
        <input className={input} type="password" placeholder="Password (min 8 chars)" value={f.password} onChange={set('password')} required minLength={8} />
        <input className={input} placeholder="Business name" value={f.business_name} onChange={set('business_name')} required />
        <select className={input} value={f.business_type} onChange={set('business_type')}>
          <option value="private">Private</option>
          <option value="government">Government</option>
        </select>
        <input className={input} placeholder="Business phone (07XXXXXXXX)" value={f.phone} onChange={set('phone')} required />
        <button disabled={busy} className="w-full rounded bg-emerald-600 p-2 font-medium text-white disabled:opacity-50">{busy ? 'Creating…' : 'Create account'}</button>
        <p className="text-center text-sm">Already registered? <Link className="text-emerald-700 underline" to="/login">Sign in</Link></p>
      </form>
    </div>
  )
}

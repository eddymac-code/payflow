import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { errorMessage } from '../lib/api'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const user = await login(email, password)
      navigate(user.role === 'admin' ? '/admin/merchants' : '/')
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }

  const fill = (e: string) => { setEmail(e); setPassword('password') }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-emerald-600">PayFlow</h1>
        <p className="text-sm text-slate-500">Merchant payments platform</p>
        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <input className="w-full rounded border p-2" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="w-full rounded border p-2" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button disabled={busy} className="w-full rounded bg-emerald-600 p-2 font-medium text-white disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="text-center text-sm">No account? <Link className="text-emerald-700 underline" to="/register">Register your business</Link></p>
        <div className="rounded bg-slate-50 p-3 text-xs text-slate-600">
          <p className="mb-1 font-semibold">Demo accounts (password: password)</p>
          <button type="button" className="mr-3 underline" onClick={() => fill('admin@payflow.test')}>Admin</button>
          <button type="button" className="mr-3 underline" onClick={() => fill('merchant@payflow.test')}>Approved merchant</button>
          <button type="button" className="underline" onClick={() => fill('pending@payflow.test')}>Pending merchant</button>
        </div>
      </form>
    </div>
  )
}

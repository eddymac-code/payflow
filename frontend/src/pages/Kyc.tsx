import { useState, type SubmitEvent } from 'react'
import { api, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import StatusBadge from '../components/StatusBadge'

export default function Kyc() {
  const { user, refresh } = useAuth()
  const m = user!.merchant!
  const [f, setF] = useState({
    business_name: m.business_name, business_type: m.business_type, phone: m.phone,
    kra_pin: m.kra_pin ?? '', registration_number: m.registration_number ?? '',
  })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const locked = m.kyc_status === 'approved' || m.kyc_status === 'pending'
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setMsg(null)
    try {
      await api.put('/merchant/kyc', f)
      await refresh()
      setMsg({ ok: true, text: 'KYC submitted. An administrator will review it.' })
    } catch (err) { setMsg({ ok: false, text: errorMessage(err) }) } finally { setBusy(false) }
  }

  const input = 'w-full rounded border p-2 disabled:bg-slate-100'
  return (
    <div className="max-w-xl space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold">Business details &amp; KYC</h1>
        <StatusBadge status={m.kyc_status} />
      </div>
      {m.kyc_status === 'rejected' && <p className="rounded bg-red-50 p-3 text-sm text-red-700">Rejected: {m.kyc_rejection_reason}. Update your details and resubmit.</p>}
      {m.kyc_status === 'pending' && <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">Your submission is awaiting review.</p>}
      {m.kyc_status === 'approved' && <p className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">You're verified and can collect payments.</p>}
      {msg && <p className={`rounded p-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
      <form onSubmit={submit} className="space-y-3 rounded-xl border bg-white p-5">
        <input className={input} disabled={locked} value={f.business_name} onChange={set('business_name')} placeholder="Business name" required />
        <select className={input} disabled={locked} value={f.business_type} onChange={set('business_type')}>
          <option value="private">Private</option>
          <option value="government">Government</option>
        </select>
        <input className={input} disabled={locked} value={f.phone} onChange={set('phone')} placeholder="Phone" required />
        <input className={input} disabled={locked} value={f.kra_pin} onChange={set('kra_pin')} placeholder="KRA PIN (e.g. P051234567K)" required />
        <input className={input} disabled={locked} value={f.registration_number} onChange={set('registration_number')} placeholder="Business registration number" required />
        {!locked && <button disabled={busy} className="rounded bg-emerald-600 px-4 py-2 font-medium text-white disabled:opacity-50">{busy ? 'Submitting…' : 'Submit for review'}</button>}
      </form>
    </div>
  )
}

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage, fmtDate, kes } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Paginated, Transaction } from '../lib/types'
import StatusBadge from '../components/StatusBadge'

type Outcome = 'success' | 'cancelled' | 'insufficient_funds' | 'timeout'

/** Stand-in for the prompt a customer would see on their phone. Calls the simulator, which fires the callback. */
function PhonePrompt({ tx, onDone }: { tx: Transaction; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const respond = async (outcome: Outcome, replay = false) => {
    setBusy(true)
    try {
      const { data } = await api.post('/simulator/respond', { checkout_request_id: tx.checkout_request_id, outcome, replay })
      if (data.callback.duplicate) setNote('Duplicate callback received → ignored (idempotent).')
      setTimeout(onDone, replay ? 1800 : 0)
    } catch (e) { setNote(errorMessage(e)) } finally { setBusy(false) }
  }

  const btn = 'w-full rounded border p-2 text-sm disabled:opacity-50'
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-xs space-y-3 rounded-2xl bg-white p-5">
        <p className="text-xs font-semibold uppercase text-emerald-600">Simulated customer phone</p>
        <p className="text-sm">M-PESA: Pay <b>{kes(tx.amount)}</b> to <b>PayFlow</b>.<br />Ref {tx.reference}. Enter PIN to confirm.</p>
        <button disabled={busy} className={`${btn} bg-emerald-600 text-white`} onClick={() => respond('success')}>Enter PIN (success)</button>
        <button disabled={busy} className={btn} onClick={() => respond('cancelled')}>Cancel</button>
        <button disabled={busy} className={btn} onClick={() => respond('insufficient_funds')}>Insufficient funds</button>
        <button disabled={busy} className={btn} onClick={() => respond('success', true)}>Success + duplicate callback</button>
        {note && <p className="text-xs text-amber-700">{note}</p>}
        <button className="w-full text-xs text-slate-500 underline" onClick={onDone}>Leave pending</button>
      </div>
    </div>
  )
}

export default function Payments() {
  const { user } = useAuth()
  const approved = user?.merchant?.kyc_status === 'approved'
  const [form, setForm] = useState({ phone: '', amount: '', description: '' })
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [prompt, setPrompt] = useState<Transaction | null>(null)
  const [filters, setFilters] = useState({ status: '', search: '', from: '', to: '' })
  const [page, setPage] = useState(1)
  const [list, setList] = useState<Paginated<Transaction> | null>(null)

  const load = useCallback(async () => {
    const params = Object.fromEntries(Object.entries({ ...filters, page }).filter(([, v]) => v !== ''))
    setList((await api.get<Paginated<Transaction>>('/transactions', { params })).data)
  }, [filters, page])
  // Loading transaction data is an external synchronization performed after the request resolves.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load() }, [load])

  // Poll while anything is pending so the UI reflects callback-driven status changes.
  const hasPending = list?.data.some((t) => t.status === 'pending')
  useEffect(() => {
    if (!hasPending) return
    const id = setInterval(() => void load(), 2500)
    return () => clearInterval(id)
  }, [hasPending, load])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setFormError('')
    try {
      const { data } = await api.post<Transaction>('/transactions', form)
      setForm({ phone: '', amount: '', description: '' })
      setPrompt(data)
      await load()
    } catch (err) { setFormError(errorMessage(err)) } finally { setBusy(false) }
  }

  const input = 'rounded border p-2 text-sm'
  return (
    <div className="space-y-6">
      {prompt && <PhonePrompt tx={prompt} onDone={() => { setPrompt(null); void load() }} />}

      <form onSubmit={submit} className="grid gap-3 rounded-xl border bg-white p-5 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Request M-Pesa payment</h2>
        {!approved && <p className="rounded bg-amber-50 p-2 text-sm text-amber-800 md:col-span-4">KYC approval is required before you can collect payments.</p>}
        {formError && <p className="rounded bg-red-50 p-2 text-sm text-red-700 md:col-span-4">{formError}</p>}
        <input className={input} placeholder="Customer phone (07XXXXXXXX)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
        <input className={input} type="number" min={1} step="0.01" placeholder="Amount (KES)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        <input className={input} placeholder="Description / reference" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <button disabled={busy || !approved} className="rounded bg-emerald-600 p-2 font-medium text-white disabled:opacity-50">{busy ? 'Sending…' : 'Send STK push'}</button>
      </form>

      <div className="rounded-xl border bg-white">
        <div className="flex flex-wrap gap-2 p-4">
          <input className={input} placeholder="Search ref / phone / receipt" value={filters.search} onChange={(e) => { setPage(1); setFilters({ ...filters, search: e.target.value }) }} />
          <select className={input} value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }) }}>
            <option value="">All statuses</option><option value="pending">Pending</option><option value="successful">Successful</option>
            <option value="failed">Failed</option><option value="reversed">Reversed</option>
          </select>
          <input className={input} type="date" value={filters.from} onChange={(e) => { setPage(1); setFilters({ ...filters, from: e.target.value }) }} />
          <input className={input} type="date" value={filters.to} onChange={(e) => { setPage(1); setFilters({ ...filters, to: e.target.value }) }} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Reference</th><th>Customer</th><th>Amount</th><th>Description</th><th>Status</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {list?.data.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="p-3 font-mono text-xs">{t.reference}</td><td>{t.customer_phone}</td><td>{kes(t.amount)}</td>
                  <td>{t.description}</td>
                  <td><StatusBadge status={t.status} />{t.failure_reason && <div className="text-xs text-slate-500">{t.failure_reason}</div>}</td>
                  <td>{fmtDate(t.created_at)}</td>
                  <td className="space-x-2 p-3 text-right">
                    {t.status === 'pending' && <button className="text-emerald-700 underline" onClick={() => setPrompt(t)}>Respond</button>}
                    <Link className="text-emerald-700 underline" to={`/receipts/${t.reference}`}>Receipt</Link>
                  </td>
                </tr>
              ))}
              {list?.data.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-slate-500">No transactions match.</td></tr>}
            </tbody>
          </table>
        </div>
        {list && list.last_page > 1 && (
          <div className="flex items-center justify-between border-t p-3 text-sm">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40">← Prev</button>
            <span>Page {list.current_page} of {list.last_page}</span>
            <button disabled={page >= list.last_page} onClick={() => setPage(page + 1)} className="disabled:opacity-40">Next →</button>
          </div>
        )}
      </div>
    </div>
  )
}

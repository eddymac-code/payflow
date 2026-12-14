import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, errorMessage, fmtDate, kes } from '../lib/api'
import type { Transaction } from '../lib/types'
import StatusBadge from '../components/StatusBadge'

export default function Receipt() {
  const { reference } = useParams()
  const [tx, setTx] = useState<Transaction | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get<Transaction>(`/transactions/${reference}`).then((r) => setTx(r.data)).catch((e) => setError(errorMessage(e)))
  }, [reference])

  const reverse = async () => {
    if (!window.confirm('Reverse this transaction?')) return
    try { setTx((await api.post<Transaction>(`/transactions/${reference}/reverse`)).data) } catch (e) { setError(errorMessage(e)) }
  }

  if (error) return <p className="text-red-700">{error}</p>
  if (!tx) return <p className="text-slate-500">Loading…</p>

  const rows: [string, ReactNode][] = [
    ['Reference', tx.reference],
    ['M-Pesa receipt', tx.mpesa_receipt ?? '—'],
    ['Merchant', tx.merchant?.business_name],
    ['Customer phone', tx.customer_phone],
    ['Description', tx.description],
    ['Payment method', 'M-Pesa (simulated)'],
    ['Status', <StatusBadge key="s" status={tx.status} />],
    ['Date', fmtDate(tx.completed_at ?? tx.created_at)],
  ]

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="rounded-xl border bg-white p-6">
        <h1 className="text-center text-lg font-bold text-emerald-600">PayFlow Receipt</h1>
        <p className="my-4 text-center text-3xl font-bold">{kes(tx.amount)}</p>
        <dl className="divide-y text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between py-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
        </dl>
      </div>
      <div className="no-print flex justify-between text-sm">
        <Link to="/payments" className="underline">← Back</Link>
        <div className="space-x-4">
          {tx.status === 'successful' && <button onClick={reverse} className="text-red-700 underline">Reverse</button>}
          <button onClick={() => window.print()} className="rounded bg-emerald-600 px-3 py-1 text-white">Print / save PDF</button>
        </div>
      </div>
    </div>
  )
}

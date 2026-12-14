import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fmtDate, kes } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Stats } from '../lib/types'
import StatusBadge from '../components/StatusBadge'

function Card({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent ?? ''}`}>{value}</p>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  useEffect(() => { api.get<Stats>('/dashboard/stats').then((r) => setStats(r.data)) }, [])

  if (!stats) return <p className="text-slate-500">Loading…</p>
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Welcome, {user?.merchant?.business_name}</h1>
        {user?.merchant?.kyc_status !== 'approved' && (
          <p className="mt-2 rounded bg-amber-50 p-3 text-sm text-amber-800">Complete KYC to start collecting payments. <Link className="underline" to="/kyc">Go to KYC</Link></p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <Card label="Collected" value={kes(stats.amount_collected)} accent="text-emerald-600" />
        <Card label="Transactions" value={stats.total} />
        <Card label="Successful" value={stats.successful} accent="text-emerald-600" />
        <Card label="Pending" value={stats.pending} accent="text-amber-600" />
        <Card label="Failed" value={stats.failed} accent="text-red-600" />
      </div>
      <div className="rounded-xl border bg-white">
        <div className="flex items-center justify-between p-4">
          <h2 className="font-semibold">Recent transactions</h2>
          <Link to="/payments" className="text-sm text-emerald-700 underline">View all / collect payment</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Reference</th><th>Customer</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {stats.recent.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="p-3"><Link className="text-emerald-700 underline" to={`/receipts/${t.reference}`}>{t.reference}</Link></td>
                  <td>{t.customer_phone}</td><td>{kes(t.amount)}</td><td><StatusBadge status={t.status} /></td><td>{fmtDate(t.created_at)}</td>
                </tr>
              ))}
              {stats.recent.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-slate-500">No transactions yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

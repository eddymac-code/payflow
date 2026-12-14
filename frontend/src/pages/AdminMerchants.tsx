import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage, fmtDate } from '../lib/api'
import type { Merchant } from '../lib/types'
import StatusBadge from '../components/StatusBadge'

export default function AdminMerchants() {
  const [merchants, setMerchants] = useState<(Merchant & { kyc_submitted_at?: string })[]>([])
  const [filter, setFilter] = useState('pending')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data } = await api.get('/admin/merchants', { params: { kyc_status: filter || undefined } })
    setMerchants(data)
  }, [filter])
  useEffect(() => { void load() }, [load])

  const review = async (id: number, decision: 'approve' | 'reject') => {
    let reason: string | undefined
    if (decision === 'reject') {
      reason = window.prompt('Reason for rejection?') ?? undefined
      if (!reason) return
    }
    try { await api.post(`/admin/merchants/${id}/review`, { decision, reason }); await load() } catch (e) { setError(errorMessage(e)) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold">Merchant KYC approvals</h1>
        <select className="rounded border p-1 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="pending">Pending</option><option value="approved">Approved</option>
          <option value="rejected">Rejected</option><option value="">All</option>
        </select>
      </div>
      {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500"><tr>
            <th className="p-3">Business</th><th>Type</th><th>KRA PIN</th><th>Reg. no.</th><th>Submitted</th><th>Status</th><th></th>
          </tr></thead>
          <tbody>
            {merchants.map((m) => (
              <tr key={m.id} className="border-t">
                <td className="p-3 font-medium">{m.business_name}<div className="text-xs font-normal text-slate-500">{m.email}</div></td>
                <td className="capitalize">{m.business_type}</td><td>{m.kra_pin ?? '—'}</td><td>{m.registration_number ?? '—'}</td>
                <td>{fmtDate(m.kyc_submitted_at ?? null)}</td><td><StatusBadge status={m.kyc_status} /></td>
                <td className="space-x-2 p-3 text-right">
                  {m.kyc_status === 'pending' && (<>
                    <button onClick={() => review(m.id, 'approve')} className="rounded bg-emerald-600 px-3 py-1 text-white">Approve</button>
                    <button onClick={() => review(m.id, 'reject')} className="rounded bg-red-600 px-3 py-1 text-white">Reject</button>
                  </>)}
                </td>
              </tr>
            ))}
            {merchants.length === 0 && <tr><td colSpan={7} className="p-6 text-center text-slate-500">Nothing here.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

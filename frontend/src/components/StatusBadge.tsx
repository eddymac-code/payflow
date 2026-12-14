const styles: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  successful: 'bg-emerald-100 text-emerald-800',
  approved: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-red-100 text-red-800',
  rejected: 'bg-red-100 text-red-800',
  reversed: 'bg-slate-200 text-slate-700',
  not_submitted: 'bg-slate-100 text-slate-600',
}

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${styles[status] ?? ''}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

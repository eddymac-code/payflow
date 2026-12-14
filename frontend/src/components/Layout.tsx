import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import StatusBadge from './StatusBadge'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="no-print border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <span className="text-lg font-bold text-emerald-600">PayFlow</span>
          <nav className="flex flex-wrap gap-1">
            {user?.role === 'merchant' && (
              <>
                <NavLink to="/" end className={link}>Dashboard</NavLink>
                <NavLink to="/payments" className={link}>Payments</NavLink>
                <NavLink to="/kyc" className={link}>Business &amp; KYC</NavLink>
              </>
            )}
            {user?.role === 'admin' && <NavLink to="/admin/merchants" className={link}>Merchant approvals</NavLink>}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            {user?.merchant && <StatusBadge status={user.merchant.kyc_status} />}
            <span className="text-slate-600">{user?.merchant?.business_name ?? user?.name}</span>
            <button className="text-slate-500 underline" onClick={async () => { await logout(); navigate('/login') }}>Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6"><Outlet /></main>
      <footer className="no-print pb-6 text-center text-xs text-slate-400">
        PayFlow Simulation (no live Daraja API integration)
      </footer>
    </div>
  )
}

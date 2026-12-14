import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './lib/auth'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Payments from './pages/Payments'
import Kyc from './pages/Kyc'
import Receipt from './pages/Receipt'
import AdminMerchants from './pages/AdminMerchants'
import type { ReactNode } from 'react'

function Protected({ role, children }: { role?: 'admin' | 'merchant'; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="p-8 text-slate-500">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin/merchants' : '/'} replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/" element={<Protected role="merchant"><Dashboard /></Protected>} />
        <Route path="/payments" element={<Protected role="merchant"><Payments /></Protected>} />
        <Route path="/kyc" element={<Protected role="merchant"><Kyc /></Protected>} />
        <Route path="/receipts/:reference" element={<Protected role="merchant"><Receipt /></Protected>} />
        <Route path="/admin/merchants" element={<Protected role="admin"><AdminMerchants /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

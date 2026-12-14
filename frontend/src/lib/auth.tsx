import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import type { User } from './types'

interface AuthState {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (payload: Record<string, string>) => Promise<User>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')))

  const refresh = useCallback(async () => {
    if (!localStorage.getItem('token')) return
    try {
      setUser((await api.get<User>('/auth/me')).data)
    } catch {
      localStorage.removeItem('token')
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('token')) return

    const controller = new AbortController()
    void api.get<User>('/auth/me', { signal: controller.signal })
      .then(({ data }) => setUser(data))
      .catch(() => {
        if (!controller.signal.aborted) {
          localStorage.removeItem('token')
          setUser(null)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [])

  const store = (data: { token: string; user: User }) => {
    localStorage.setItem('token', data.token)
    setUser(data.user)
    return data.user
  }

  const value: AuthState = {
    user, loading, refresh,
    login: async (email, password) => store((await api.post('/auth/login', { email, password })).data),
    register: async (payload) => store((await api.post('/auth/register', payload)).data),
    logout: async () => {
      try { await api.post('/auth/logout') } finally {
        localStorage.removeItem('token')
        setUser(null)
      }
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

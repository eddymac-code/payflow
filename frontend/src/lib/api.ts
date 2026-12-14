import axios, { AxiosError } from 'axios'

export const api = axios.create({ baseURL: '/api', headers: { Accept: 'application/json' } })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** Turns Laravel validation / abort errors into one readable string. */
export function errorMessage(err: unknown): string {
  const e = err as AxiosError<{ message?: string; errors?: Record<string, string[]> }>
  const errors = e.response?.data?.errors
  if (errors) return Object.values(errors).flat().join(' ')
  return e.response?.data?.message ?? 'Something went wrong. Please try again.'
}

export const kes = (n: number | string) =>
  new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 2 }).format(Number(n))

export const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleString('en-KE') : '—')

export type KycStatus = 'not_submitted' | 'pending' | 'approved' | 'rejected'
export type TxStatus = 'pending' | 'successful' | 'failed' | 'reversed'

export interface Merchant {
  id: number
  business_name: string
  business_type: 'government' | 'private'
  email: string
  phone: string
  kra_pin: string | null
  registration_number: string | null
  kyc_status: KycStatus
  kyc_rejection_reason: string | null
}

export interface User {
  id: number
  name: string
  email: string
  role: 'admin' | 'merchant'
  merchant: Merchant | null
}

export interface Transaction {
  id: number
  reference: string
  customer_phone: string
  amount: string
  description: string
  payment_method: string
  status: TxStatus
  checkout_request_id: string | null
  mpesa_receipt: string | null
  failure_reason: string | null
  created_at: string
  completed_at: string | null
  merchant?: Merchant
}

export interface Paginated<T> {
  data: T[]
  current_page: number
  last_page: number
  total: number
}

export interface Stats {
  total: number
  successful: number
  pending: number
  failed: number
  reversed: number
  amount_collected: number
  recent: Transaction[]
}

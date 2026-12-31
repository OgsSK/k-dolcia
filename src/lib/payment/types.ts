export type PaymentMethod = 'cash_on_delivery' | 'online_transfer'

export interface PaymentInstructions {
  recipientNumber: string | null
  amount: number
  orderNumber: string
  instructions: string | null
}

export interface DeliveryZone {
  id: string
  store_id: string
  name: string
  fee: number
  min_order_amount: number | null
  estimated_minutes: number | null
  is_active: boolean
  display_order: number
}
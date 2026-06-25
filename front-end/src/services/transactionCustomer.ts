export type TransactionStatus =
  | "WAITING_FOR_PAYMENT"
  | "WAITING_FOR_ADMIN_CONFIRMATION"
  | "DONE"
  | "REJECTED"
  | "CANCELED";

export interface TransactionCustomer {
  id: number;
  user_id: number;
  event_id: number;
  status: TransactionStatus;
  total_price: number;
  original_price: number;
  discount_amount: number;
  final_price: number;
  points_used: number;
  payment_proof?: string;
  expired_at: string;
  created_at: string;
  events?: {
    title: string;
    price?: number;
  };
}
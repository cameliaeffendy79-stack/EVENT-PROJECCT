import api from "../lib/api";

/////////////////////////////////////////////////////
// TYPES
/////////////////////////////////////////////////////

export type TransactionStatus =
  | "WAITING_FOR_PAYMENT"
  | "WAITING_FOR_ADMIN_CONFIRMATION"
  | "DONE"
  | "REJECTED"
  | "CANCELED";

export interface Transaction {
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
    id: number;
    title?: string;
  };

  transaction_items?: {
    id: number;
    quantity?: number;
    subtotal?: number;
    tickets?: {
      id: number;
      name?: string;
      price?: number;
    };
  }[];
}

/////////////////////////////////////////////////////
// ✅ CREATE TRANSACTION
/////////////////////////////////////////////////////

export async function createTransaction(data: {
  event_id: number;
  ticket_id: number;
  quantity: number;
  points_used?: number; // Tambahan opsional poin
}) {
  const response = await api.post("/transactions", data);
  return response.data;
}

/////////////////////////////////////////////////////
// ✅ GET MY TRANSACTIONS (CUSTOMER)
/////////////////////////////////////////////////////

export async function getMyTransactions() {
  const response = await api.get("/transactions/my-transactions");
  return response.data.data;
}

/////////////////////////////////////////////////////
// ✅ GET TRANSACTION DETAIL
/////////////////////////////////////////////////////

export async function getTransactionDetail(id: number) {
  const response = await api.get(`/transactions/${id}`);
  return response.data.data;
}

/////////////////////////////////////////////////////
// ✅ GET ORGANIZER TRANSACTIONS
/////////////////////////////////////////////////////

export async function getOrganizerTransactions() {
  const response = await api.get("/transactions/organizer");
  return response.data.data;
}

/////////////////////////////////////////////////////
// ✅ ACCEPT TRANSACTION (ORGANIZER)
/////////////////////////////////////////////////////

export async function acceptTransaction(id: number) {
  const response = await api.patch(`/transactions/${id}/accept`);
  return response.data;
}

/////////////////////////////////////////////////////
// ✅ REJECT TRANSACTION (ORGANIZER)
/////////////////////////////////////////////////////

export async function rejectTransaction(id: number) {
  const response = await api.patch(`/transactions/${id}/reject`);
  return response.data;
}

/////////////////////////////////////////////////////
// ✅ CANCEL TRANSACTION (CUSTOMER)
/////////////////////////////////////////////////////

export async function cancelTransaction(id: number) {
  const response = await api.patch(`/transactions/${id}/cancel`);
  return response.data;
}

/////////////////////////////////////////////////////
// ✅ GET ALL ATTENDEES (ORGANIZER)
/////////////////////////////////////////////////////

export async function getAllAttendees() {
  const response = await api.get("/transactions/organizer");
  return response.data.data;
}

/////////////////////////////////////////////////////
// ✅ UPLOAD PAYMENT PROOF
/////////////////////////////////////////////////////

export async function uploadPaymentProof(id: number, formData: FormData) {
  const response = await api.patch(`/transactions/${id}/payment-proof`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
}
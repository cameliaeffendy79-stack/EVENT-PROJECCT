import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../lib/api";

const fmt = (n: number): string => `Rp ${n.toLocaleString("id-ID")}`;

interface TransactionItem {
  quantity: number;
  tickets: {
    name: string;
  };
}

interface Transaction {
  id: number;
  created_at: string;
  original_price: number;
  final_price: number;
  discount_amount: number;
  status: string;
  events: {
    title: string;
    location: string;
  };
  transaction_items: TransactionItem[];
}



export default function TransactionDetailCustomer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const fetchDetail = async () => {
    try {
      const { data } = await api.get(`/transactions/${id}`);
      setTransaction(data.data);
    } catch (error) {
      console.error("Gagal memuat invoice:", error);
      alert("Gagal memuat detail transaksi");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelTransaction = async () => {
  const confirmCancel = window.confirm(
    "Are you sure you want to cancel this transaction?"
  );

  if (!confirmCancel) return;

  try {
    await api.patch(`/transactions/${transaction.id}/cancel`);

    alert("Transaction cancelled successfully");

    fetchDetail();
  } catch (error: any) {
    console.error(error);

    alert(
      error?.response?.data?.message ||
        "Failed to cancel transaction"
    );
  }
};

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border, #cbd5e1)", borderTopColor: "var(--accent, #3b82f6)" }}
          />
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading detail…</p>
        </div>
      </div>
    );
  }
  if (!transaction) return <div className="p-10 text-center">Transaksi tidak ditemukan.</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Tombol Kembali */}
        <button 
          onClick={() => navigate("/customer/transactions")} 
          className="mb-6 flex items-center gap-2 text-slate-600 hover:text-slate-900 transition"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Kembali ke Daftar Transaksi
        </button>

        {/* Invoice Card */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Invoice Pembayaran</h2>
            <p className="text-slate-400 text-sm">ID Transaksi: #{transaction.id}</p>

            {transaction.created_at && (
          <p className="text-slate-400 text-sm mt-1">
            Tanggal: {new Date(transaction.created_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric"
            })}
          </p>
          
        )}
 
          </div>

          <div className="space-y-6">
            {/* Info Event */}
            <div className="bg-slate-50 p-4 rounded-xl">
              <h3 className="font-bold text-slate-800">{transaction.events?.title}</h3>
              <p className="text-sm text-slate-500">{transaction.events?.location}</p>
            </div>

            {/* List Item */}
            <div className="border-t border-dashed pt-4">
              <div className="flex justify-between text-sm py-2">
                <span className="text-slate-500">Total Tiket</span>
                <span className="font-medium">
                  {transaction.transaction_items?.[0]?.quantity || 1}x {transaction.transaction_items?.[0]?.tickets?.name}
                </span>
              </div>
              <div className="flex justify-between text-sm py-2">
                <span className="text-slate-500">Harga Satuan</span>
                <span className="font-medium">{fmt(transaction.original_price)}</span>
              </div>
            </div>

            {/* Diskon */}
            {transaction.discount_amount > 0 && (
              <div className="bg-emerald-50 p-3 rounded-lg flex justify-between text-sm text-emerald-700">
                <span>Diskon (Kupon/Poin/Voucher)</span>
                <span className="font-bold">- {fmt(transaction.discount_amount)}</span>
              </div>
            )}

            {/* Total */}
            <div className="border-t pt-4 flex justify-between items-center text-lg font-bold">
              <span>Total Bayar</span>
              <span className="text-blue-600">{fmt(transaction.final_price)}</span>
            </div>
          </div>

          <div className="mt-8 text-center text-xs text-slate-400">
            Terima kasih telah melakukan pembelian. Tiket akan dikirim setelah admin mengonfirmasi pembayaran Anda.
          </div>

          <div className="mt-8 flex flex-col gap-3">
                {(transaction.status === "WAITING_FOR_PAYMENT" ||
                    transaction.status ===
                    "WAITING_FOR_ADMIN_CONFIRMATION") && (
                    <button
                    onClick={handleCancelTransaction}
                    className="w-full py-3 rounded-xl font-bold text-white hover:opacity-90 transition"
                    style={{
                        background: "#dc2626",
                    }}
                    >
                    Cancel Transaction
                    </button>
                )}

                <button
                    onClick={() =>
                    navigate("/customer/transactions")
                    }
                    className="w-full py-3 rounded-xl font-bold transition hover:opacity-90"
                    style={{
                    background: "var(--accent)",
                    color: "#fff",
                    }}
                >
                    Back to Transactions
                </button>
                </div>
        </div>
      </div>
    </div>
  );
}
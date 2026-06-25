import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../lib/api";

export default function TransactionDetailOrganizer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchDetail();
  }, []);

  const fetchDetail = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await api.get(`/transactions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTransaction(response.data.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!window.confirm("Accept this payment?")) return;
    setProcessing(true);
    try {
      const token = localStorage.getItem("token");
      await api.patch(`/transactions/${id}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Transaction approved!");
      fetchDetail();
    } catch (error: any) {
      alert(error.response?.data?.message || "Action failed");
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!window.confirm("Reject this payment?")) return;
    setProcessing(true);
    try {
      const token = localStorage.getItem("token");
      await api.patch(`/transactions/${id}/reject`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Transaction rejected!");
      fetchDetail();
    } catch (error: any) {
      alert(error.response?.data?.message || "Action failed");
    } finally {
      setProcessing(false);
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
  if (!transaction) return <div className="p-10">Transaction not found</div>;

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6 text-slate-800">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
      >
        <span className="material-symbols-outlined text-base">arrow_back</span> Back to List
      </button>

      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="flex justify-between items-center border-b pb-4">
          <div>
            <span className="text-xs text-slate-400 font-bold uppercase">Transaction ID</span>
            <h2 className="text-xl font-mono font-bold text-slate-900">#{transaction.id}</h2>
            {transaction.created_at && (
            <p className="text-xs text-slate-500 mt-1">
              Date: {new Date(transaction.created_at).toLocaleString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              })}
            </p>
          )}
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            {transaction.status.replace(/_/g, " ")}
          </span>
        </div>

        {/* Customer Info */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Customer Info</h3>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="font-bold text-slate-900">{transaction.users?.name || "Unknown"}</p>
            <p className="text-sm text-slate-500">{transaction.users?.email}</p>
          </div>
        </div>

        {/* Event Info */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Event Title</h3>
          <p className="text-lg font-bold text-slate-900">{transaction.events?.title || "-"}</p>
        </div>

        {/* Items */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Items Ordered</h3>
          <div className="space-y-2">
            {transaction.transaction_items?.map((item: any) => (
              <div key={item.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between text-sm">
                <div>
                  <p className="font-bold text-slate-800">{item.tickets?.name || "Ticket"}</p>
                  <p className="text-xs text-slate-500">Qty: {item.quantity}x</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 text-xs">Price: Rp {item.price?.toLocaleString("id-ID")}</p>
                  <p className="font-bold text-slate-900">Subtotal: Rp {item.subtotal?.toLocaleString("id-ID")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Summary */}
        <div className="border-t pt-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Payment Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Original Price</span>
              <span>Rp {transaction.original_price?.toLocaleString("id-ID")}</span>
              
            </div>
            {(transaction.points_used || 0) > 0 && (
              <div className="flex justify-between text-blue-600 font-medium">
                <span>Points Used</span>
                <span>- Rp {transaction.points_used?.toLocaleString("id-ID")}</span>
              </div>
            )}
            {(transaction.discount_amount - (transaction.points_used || 0)) > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Promo Discount</span>
                <span>- Rp {(transaction.discount_amount - (transaction.points_used || 0))?.toLocaleString("id-ID")}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black text-slate-900 border-t pt-2 mt-2">
              <span>Final Price</span>
              <span className="text-blue-600">Rp {transaction.final_price?.toLocaleString("id-ID")}</span>
            </div>
          </div>
        </div>

        {/* Payment Proof Image */}
        {transaction.payment_proof && (
          <div className="border-t pt-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Payment Proof</h3>
            <div className="max-w-md rounded-2xl border overflow-hidden p-2 bg-slate-50">
              <img
                src={transaction.payment_proof}
                alt="Payment Proof"
                className="w-full h-auto max-h-96 object-contain mx-auto rounded-xl"
              />
            </div>
          </div>
        )}

        {/* Action Bar */}
        {transaction.status === "WAITING_FOR_ADMIN_CONFIRMATION" && (
          <div className="flex items-center gap-4 border-t pt-6">
            <button
              onClick={handleAccept}
              disabled={processing}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition disabled:opacity-50 text-sm"
            >
              Accept Transaction
            </button>
            <button
              onClick={handleReject}
              disabled={processing}
              className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl transition disabled:opacity-50 text-sm"
            >
              Reject Transaction
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
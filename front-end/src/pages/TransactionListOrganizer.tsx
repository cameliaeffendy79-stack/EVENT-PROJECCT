import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

interface Transaction {
  id: number;
  user_id: number;
  event_id: number;
  status: string;
  total_price?: number;
  original_price?: number;
  discount_amount?: number;
  final_price?: number;
  points_used?: number;
  payment_proof?: string;
  created_at: string;

  users?: {
    name: string;
    email: string;
  };

  events?: {
    title: string;
  };

  transaction_items?: {
    quantity?: number;
  }[];
}

/* ===================== SIDEBAR ===================== */
function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const navItems = [
  { label: "Dashboard",    icon: "dashboard",     path: "/dashboard-organizer" },
  { label: "My Events",    icon: "event",         path: "/my-events" },
  { label: "Vouchers",     icon: "confirmation_number", path: "/organizer/vouchers" }, // 💡 MENU BARU
  { label: "Transactions", icon: "receipt_long",  path: "/organizer/transactions" },
  { label: "Analytics",    icon: "bar_chart",     path: "/organizer/analytics" },
  { label: "Attendees",    icon: "group",         path: "/organizer/attendees" },
  { label: "Reviews",      icon: "reviews",             path: "/organizer/reviews" },
];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-20 lg:hidden"
          style={{ background: "rgba(0,0,0,0.3)", backdropFilter: "blur(2px)" }}
          onClick={onClose}
        />
      )}
      <aside
        style={{
          background: "var(--bg)",
          borderRight: "1px solid var(--border)",
          transition: "transform 0.3s cubic-bezier(.4,0,.2,1)",
        }}
        className={`
          fixed left-0 top-0 h-screen w-64 flex flex-col px-5 py-7 z-30
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        <div className="flex items-center gap-3 mb-10">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--accent-bg)", border: "1px solid var(--accent-border)" }}
          >
            <span className="material-symbols-outlined" style={{ color: "var(--accent)", fontSize: 20 }}>
              calendar_month
            </span>
          </div>
          <div>
            <p className="font-semibold text-base leading-tight" style={{ color: "var(--text-h, #0f172a)" }}>
              EventHub<span style={{ color: "var(--accent, #3b82f6)" }}>.com</span>
            </p>
            <p className="text-xs" style={{ color: "var(--text)", opacity: 0.6 }}>
              Organizer Portal
            </p>
          </div>
        </div>

        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => { navigate(item.path); onClose(); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150"
              style={{ color: "var(--text)", background: "transparent" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--accent-bg)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <span className="material-symbols-outlined text-[18px]" style={{ color: "var(--accent)" }}>
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <button
          onClick={() => { navigate("/create-event"); onClose(); }}
          className="w-full py-3 rounded-xl text-sm font-semibold mb-2 transition-opacity hover:opacity-90"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          + Create Event
        </button>
        <button
          onClick={() => { logout(); navigate("/login"); }}
          className="w-full py-2.5 rounded-xl text-sm font-medium"
          style={{ border: "1px solid var(--border)", color: "var(--text)", background: "transparent" }}
        >
          Log out
        </button>
      </aside>
    </>
  );
}

/* ===================== MAIN COMPONENT ===================== */
export default function TransactionListOrganizer() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await api.get("/transactions/organizer", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTransactions(response.data.data ?? []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id: number) => {
    if (!window.confirm("Are you sure you want to ACCEPT this transaction?")) return;
    setProcessingId(id);
    try {
      const token = localStorage.getItem("token");
      await api.patch(`/transactions/${id}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Transaction accepted successfully!");
      fetchTransactions();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to accept transaction");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: number) => {
    if (!window.confirm("Are you sure you want to REJECT this transaction?")) return;
    setProcessingId(id);
    try {
      const token = localStorage.getItem("token");
      await api.patch(`/transactions/${id}/reject`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      alert("Transaction rejected successfully!");
      fetchTransactions();
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to reject transaction");
    } finally {
      setProcessingId(null);
    }
  };

  const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
    WAITING_FOR_PAYMENT:          { bg: "rgba(234,179,8,0.12)",   color: "#b45309", label: "Awaiting Payment" },
    WAITING_FOR_ADMIN_CONFIRMATION: { bg: "rgba(59,130,246,0.12)",  color: "#2563eb", label: "Awaiting Confirmation" },
    DONE:                           { bg: "rgba(34,197,94,0.12)",   color: "#16a34a", label: "Done" },
    REJECTED:                       { bg: "rgba(239,68,68,0.12)",   color: "#dc2626", label: "Rejected" },
    EXPIRED:                        { bg: "rgba(156,163,175,0.18)", color: "#6b7280", label: "Expired" },
    CANCELED:                       { bg: "rgba(156,163,175,0.18)", color: "#6b7280", label: "Canceled" },
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border, #cbd5e1)", borderTopColor: "var(--accent, #3b82f6)" }}
          />
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading transactions…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg, #fff)" }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64">
        {/* HEADER */}
        <header
          className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 lg:px-8"
          style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)" }}
        >
          <button
            className="lg:hidden p-2 rounded-xl"
            style={{ border: "1px solid var(--border)" }}
            onClick={() => setSidebarOpen(true)}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ color: "var(--text)" }}>menu</span>
          </button>

          <div className="hidden lg:block">
            <h2 className="text-lg font-semibold leading-tight" style={{ color: "var(--text-h)" }}>Dashboard</h2>
            <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>
              Welcome back, {user?.name}
            </p>
          </div>

          <p className="lg:hidden text-base font-semibold" style={{ color: "var(--text-h)" }}>Dashboard</p>

          <div className="flex items-center gap-3">
            {/* 3. TOMBOL PROMOSI VOUCHER GLOBAL DI HEADER */}
            <button
              onClick={() => setVoucherModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all duration-150 bg-[var(--accent-bg)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
              style={{ borderColor: "var(--accent-border)" }}
            >
              <span className="material-symbols-outlined text-[16px]">confirmation_number</span>
              Create Voucher
            </button>

            <button
              onClick={() => navigate("/create-event")}
              className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Create Event
            </button>
             {/* Tombol Profil */}
            <button 
              onClick={() => navigate("/organizer/profile")} 
              className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden border" 
              style={{ background: "var(--accent-bg)", borderColor: "var(--border)" }}
            >
              {user?.profile_picture ? (
                <img src={`${user.profile_picture}?t=${new Date().getTime()}`} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="font-bold text-sm" style={{ color: "var(--accent)" }}>
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              )}
            </button>

            
          </div>
        </header>

        {/* BODY CONTENT */}
        <main className="px-5 py-6 lg:px-8 lg:py-8 max-w-7xl mx-auto space-y-6">
          
          {transactions.length === 0 ? (
            <div 
              className="rounded-2xl p-16 text-center"
              style={{ background: "var(--bg, #fff)", border: "1px solid var(--border, #e2e8f0)", boxShadow: "var(--shadow, 0 1px 3px rgba(0,0,0,0.05))" }}
            >
              <span className="material-symbols-outlined text-5xl opacity-30 block mb-3" style={{ color: "var(--text, #64748b)" }}>
                receipt_long
              </span>
              <h3 className="text-base font-semibold mb-1" style={{ color: "var(--text-h, #0f172a)" }}>No transactions found</h3>
              <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.7 }}>There are no bookings recorded for your events yet.</p>
            </div>
          ) : (
            <div
              className="rounded-2xl overflow-hidden"
              style={{ background: "var(--bg, #fff)", border: "1px solid var(--border, #e2e8f0)", boxShadow: "var(--shadow, 0 1px 3px rgba(0,0,0,0.05))" }}
            >
              <div className="px-6 py-5" style={{ borderBottom: "1px solid var(--border, #e2e8f0)" }}>
                <h3 className="text-base font-semibold" style={{ color: "var(--text-h, #0f172a)" }}>Incoming Orders</h3>
                <p className="text-sm mt-0.5" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>List of all registered customer invoices</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border, #e2e8f0)", background: "#fafafa" }}>
                      {["ID", "Customer", "Event", "Quantity", "Amount", "Status", "Actions"].map((h) => (
                        <th
                          key={h}
                          className={`px-6 py-3.5 text-xs font-semibold uppercase tracking-wider ${h === "Actions" ? "text-right" : ""}`}
                          style={{ color: "var(--text, #64748b)", opacity: 0.6 }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--border, #e2e8f0)" }}>
                    {transactions.map((transaction) => {
                      const s = STATUS_STYLES[transaction.status] ?? { bg: "var(--accent-bg, #f1f5f9)", color: "var(--accent, #3b82f6)", label: transaction.status };
                      const totalQty = transaction.transaction_items?.reduce((acc, curr) => acc + (curr.quantity || 0), 0) || 0;
                      const customerName = transaction.users?.name || "Unknown Customer";

                      return (
                        <tr
                          key={transaction.id}
                          className="transition-colors"
                          onMouseEnter={e => (e.currentTarget.style.background = "var(--accent-bg, #f1f5f9)")}
                          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                        >
                          {/* ID */}
                          <td className="px-6 py-4 font-mono text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
                            #{transaction.id}
                          </td>

                          {/* Customer */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                                style={{ background: "var(--accent-bg, #f1f5f9)", color: "var(--accent, #3b82f6)" }}
                              >
                                {customerName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="text-sm font-medium block" style={{ color: "var(--text-h, #0f172a)" }}>
                                  {customerName}
                                </span>
                                <span className="text-xs block" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
                                  {transaction.users?.email}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Event Title */}
                          <td className="px-6 py-4 text-sm max-w-[200px] truncate" style={{ color: "var(--text, #64748b)", opacity: 0.8 }}>
                            {transaction.events?.title || "-"}
                          </td>

                          {/* Quantity */}
                          <td className="px-6 py-4 text-sm" style={{ color: "var(--text, #64748b)" }}>
                            {totalQty} Pcs
                          </td>

                          {/* Final Price */}
                          <td className="px-6 py-4">
                            <span className="text-sm font-semibold" style={{ color: "var(--accent, #3b82f6)" }}>
                              Rp {(transaction.final_price ?? transaction.total_price ?? 0).toLocaleString("id-ID")}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4">
                            <span
                              className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap inline-block"
                              style={{ background: s.bg, color: s.color }}
                            >
                              {s.label}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => navigate(`/organizer/transactions/${transaction.id}`)}
                                className="px-3 py-1.5 rounded-xl border text-xs font-semibold transition"
                                style={{ borderColor: "var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)", background: "#fff" }}
                                onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"}
                                onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                              >
                                Details
                              </button>

                              {transaction.status === "WAITING_FOR_ADMIN_CONFIRMATION" && (
                                <>
                                  <button
                                    onClick={() => handleAccept(transaction.id)}
                                    disabled={processingId === transaction.id}
                                    className="px-3 py-1.5 rounded-xl text-white text-xs font-bold transition disabled:opacity-50"
                                    style={{ background: "#16a34a" }}
                                  >
                                    Accept
                                  </button>
                                  <button
                                    onClick={() => handleReject(transaction.id)}
                                    disabled={processingId === transaction.id}
                                    className="px-3 py-1.5 rounded-xl text-white text-xs font-bold transition disabled:opacity-50"
                                    style={{ background: "#dc2626" }}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
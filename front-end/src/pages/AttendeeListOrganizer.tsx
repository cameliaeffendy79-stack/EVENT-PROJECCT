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
    { label: "Dashboard", icon: "dashboard", path: "/dashboard-organizer" },
    { label: "My Events", icon: "event", path: "/my-events" },
    { label: "Vouchers",     icon: "confirmation_number", path: "/organizer/vouchers" },
    { label: "Transactions", icon: "receipt_long", path: "/organizer/transactions" },
    { label: "Analytics", icon: "bar_chart", path: "/organizer/analytics" },
    { label: "Attendees", icon: "group", path: "/organizer/attendees" },
    { label: "Reviews",      icon: "reviews",             path: "/organizer/reviews" },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-20 lg:hidden"
          style={{ background: "rgba(0,0,0,0.3)", backdropFilter: "blur(2px)" }}
          onClick={onClose}
        />
      )}
      <aside
        style={{
          background: "var(--bg, #fff)",
          borderRight: "1px solid var(--border, #e2e8f0)",
          transition: "transform 0.3s cubic-bezier(.4,0,.2,1)",
        }}
        className={`
          fixed left-0 top-0 h-screen w-64 flex flex-col px-5 py-7 z-30
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 mb-10">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--accent-bg, #f1f5f9)", border: "1px solid var(--accent-border, #cbd5e1)" }}
          >
            <span className="material-symbols-outlined" style={{ color: "var(--accent, #3b82f6)", fontSize: 20 }}>
              calendar_month
            </span>
          </div>
          <div>
            <p className="font-semibold text-base leading-tight" style={{ color: "var(--text-h, #0f172a)" }}>
              EventHub<span style={{ color: "var(--accent, #3b82f6)" }}>.com</span>
            </p>
            <p className="text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
              Organizer Portal
            </p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = window.location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); onClose(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left"
                style={{
                  color: isActive ? "#fff" : "var(--text, #64748b)",
                  background: isActive ? "var(--accent, #3b82f6)" : "transparent"
                }}
                onMouseEnter={e => {
                  if(!isActive) e.currentTarget.style.background = "var(--accent-bg, #f1f5f9)";
                }}
                onMouseLeave={e => {
                  if(!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                <span 
                  className="material-symbols-outlined text-[18px]" 
                  style={{ color: isActive ? "#fff" : "var(--accent, #3b82f6)" }}
                >
                  {item.icon}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => { navigate("/create-event"); onClose(); }}
          className="w-full py-3 rounded-xl text-sm font-semibold mb-2 transition-opacity hover:opacity-90"
          style={{ background: "var(--accent, #3b82f6)", color: "#fff" }}
        >
          + Create Event
        </button>
        <button
          onClick={logout}
          className="w-full py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-red-50"
          style={{ border: "1px solid var(--border, #e2e8f0)", color: "#dc2626", background: "transparent" }}
        >
          Log out
        </button>
      </aside>
    </>
  );
}

/* ===================== MAIN COMPONENT ===================== */
export default function AttendeeListOrganizer() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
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
      console.error("Failed to fetch attendees data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Saring data hanya untuk transaksi yang berstatus sukses / "DONE" (Peserta Resmi)
  const officialAttendees = transactions.filter((trx) => trx.status === "DONE");

  // Kalkulasi total tiket/peserta dari item transaksi
  const totalAttendeesCount = officialAttendees.reduce((sum, trx) => {
    const qty = trx.transaction_items?.reduce((itemSum, item) => itemSum + (item.quantity || 0), 0) || 0;
    return sum + qty;
  }, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border, #cbd5e1)", borderTopColor: "var(--accent, #3b82f6)" }}
          />
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading attendees data…</p>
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
          style={{ background: "var(--bg, #fff)", borderBottom: "1px solid var(--border, #e2e8f0)" }}
        >
          <button
            className="lg:hidden p-2 rounded-xl"
            style={{ border: "1px solid var(--border, #e2e8f0)" }}
            onClick={() => setSidebarOpen(true)}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ color: "var(--text, #64748b)" }}>menu</span>
          </button>

          <div className="hidden lg:block">
            <h2 className="text-lg font-semibold leading-tight" style={{ color: "var(--text-h, #0f172a)" }}>Attendees</h2>
            <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
              View and track approved event participants
            </p>
          </div>

          <p className="lg:hidden text-base font-semibold" style={{ color: "var(--text-h, #0f172a)" }}>Attendees</p>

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

        {/* MAIN BODY */}
        <main className="px-5 py-6 lg:px-8 lg:py-8 max-w-7xl mx-auto space-y-6">
          
          {/* STATS HERO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl border flex items-center gap-4" style={{ background: "var(--bg, #fff)", borderColor: "var(--border, #e2e8f0)" }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-green-50 text-green-600 flex-shrink-0">
                <span className="material-symbols-outlined text-2xl">group</span>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Attendees</p>
                <p className="text-2xl font-bold mt-0.5" style={{ color: "var(--text-h, #0f172a)" }}>{totalAttendeesCount} Pax</p>
              </div>
            </div>

            <div className="p-5 rounded-2xl border flex items-center gap-4" style={{ background: "var(--bg, #fff)", borderColor: "var(--border, #e2e8f0)" }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600 flex-shrink-0">
                <span className="material-symbols-outlined text-2xl">confirmation_number</span>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Approved Orders</p>
                <p className="text-2xl font-bold mt-0.5" style={{ color: "var(--text-h, #0f172a)" }}>{officialAttendees.length} Invoices</p>
              </div>
            </div>
          </div>

          {/* TABLE / EMPTY STATE */}
          {officialAttendees.length === 0 ? (
            <div 
              className="rounded-2xl p-16 text-center"
              style={{ background: "var(--bg, #fff)", border: "1px solid var(--border, #e2e8f0)", boxShadow: "var(--shadow, 0 1px 3px rgba(0,0,0,0.05))" }}
            >
              <span className="material-symbols-outlined text-5xl opacity-30 block mb-3" style={{ color: "var(--text, #64748b)" }}>
                group_canceled
              </span>
              <h3 className="text-base font-semibold mb-1" style={{ color: "var(--text-h, #0f172a)" }}>No attendees found</h3>
              <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.7 }}>Approved participants will automatically list here once orders are DONE.</p>
            </div>
          ) : (
            <div
              className="rounded-2xl overflow-hidden"
              style={{ background: "var(--bg, #fff)", border: "1px solid var(--border, #e2e8f0)", boxShadow: "var(--shadow, 0 1px 3px rgba(0,0,0,0.05))" }}
            >
              <div className="px-6 py-5" style={{ borderBottom: "1px solid var(--border, #e2e8f0)" }}>
                <h3 className="text-base font-semibold" style={{ color: "var(--text-h, #0f172a)" }}>Attendee List</h3>
                <p className="text-sm mt-0.5" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Active participants holding valid event passes</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border, #e2e8f0)", background: "#fafafa" }}>
                      {["Invoice ID", "Attendee Info", "Event Name", "Ticket Qty", "Status"].map((h) => (
                        <th
                          key={h}
                          className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider"
                          style={{ color: "var(--text, #64748b)", opacity: 0.6 }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--border, #e2e8f0)" }}>
                    {officialAttendees.map((attendee) => {
                      const totalQty = attendee.transaction_items?.reduce((acc, curr) => acc + (curr.quantity || 0), 0) || 0;
                      const attendeeName = attendee.users?.name || "Unknown Attendee";

                      return (
                        <tr
                          key={attendee.id}
                          className="transition-colors"
                          onMouseEnter={e => (e.currentTarget.style.background = "var(--accent-bg, #f1f5f9)")}
                          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                        >
                          {/* Invoice ID */}
                          <td className="px-6 py-4 font-mono text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
                            #{attendee.id}
                          </td>

                          {/* Attendee Info */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                                style={{ background: "var(--accent-bg, #f1f5f9)", color: "var(--accent, #3b82f6)" }}
                              >
                                {attendeeName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="text-sm font-medium block" style={{ color: "var(--text-h, #0f172a)" }}>
                                  {attendeeName}
                                </span>
                                <span className="text-xs block" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
                                  {attendee.users?.email}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Event Title */}
                          <td className="px-6 py-4 text-sm max-w-[220px] truncate" style={{ color: "var(--text, #64748b)", opacity: 0.8 }}>
                            {attendee.events?.title || "-"}
                          </td>

                          {/* Ticket Qty */}
                          <td className="px-6 py-4 text-sm font-medium" style={{ color: "var(--text-h, #0f172a)" }}>
                            {totalQty} Pcs
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4">
                            <span
                              className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap inline-block"
                              style={{ background: "rgba(34,197,94,0.12)", color: "#16a34a" }}
                            >
                              Active Pass
                            </span>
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
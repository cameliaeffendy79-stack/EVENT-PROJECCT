import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import CreateVoucherModal from "../components/CreateVoucherModal"; // 1. Import komponen modal voucher

/* ===================== TYPES ===================== */
interface Transaction {
  id: number;
  status: string;
  final_price: number;
  total_price: number;
  points_used: number;
  discount_amount: number;
  users: { id: number; name: string; email: string } | null;
  events: { id: number; title: string } | null;
  transaction_items: { quantity: number }[];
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

/* ===================== STAT CARD ===================== */
function StatCard({
  icon, label, value, sub,
}: {
  icon: string; label: string; value: string; sub?: string;
}) {
  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-4"
      style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium" style={{ color: "var(--text)", opacity: 0.7 }}>{label}</p>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "var(--accent-bg)" }}>
          <span className="material-symbols-outlined text-[18px]" style={{ color: "var(--accent)" }}>{icon}</span>
        </div>
      </div>
      <p className="text-3xl font-semibold leading-none" style={{ color: "var(--text-h)", letterSpacing: "-1px" }}>
        {value}
      </p>
      {sub && <p className="text-xs" style={{ color: "var(--text)", opacity: 0.5 }}>{sub}</p>}
    </div>
  );
}

/* ===================== STATUS BADGE ===================== */
const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  WAITING_FOR_PAYMENT:          { bg: "rgba(234,179,8,0.12)",   color: "#b45309", label: "Awaiting Payment" },
  WAITING_FOR_ADMIN_CONFIRMATION: { bg: "rgba(59,130,246,0.12)",  color: "#2563eb", label: "Awaiting Confirmation" },
  DONE:                           { bg: "rgba(34,197,94,0.12)",   color: "#16a34a", label: "Done" },
  REJECTED:                       { bg: "rgba(239,68,68,0.12)",   color: "#dc2626", label: "Rejected" },
  EXPIRED:                        { bg: "rgba(156,163,175,0.18)", color: "#6b7280", label: "Expired" },
  CANCELED:                       { bg: "rgba(156,163,175,0.18)", color: "#6b7280", label: "Canceled" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? { bg: "var(--accent-bg)", color: "var(--accent)", label: status };
  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
      style={{ background: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  );
}

/* ===================== TRANSACTION TABLE ===================== */
function TransactionTable({ transactions, onRowClick }: { transactions: Transaction[]; onRowClick: (id: number) => void }) {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}
    >
      <div className="px-6 py-5" style={{ borderBottom: "1px solid var(--border)" }}>
        <h3 className="text-base font-semibold" style={{ color: "var(--text-h)" }}>Recent Transactions</h3>
        <p className="text-sm mt-0.5" style={{ color: "var(--text)", opacity: 0.6 }}>Latest booking activity</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {["Customer", "Event", "Amount", "Status"].map((h) => (
                <th
                  key={h}
                  className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text)", opacity: 0.5 }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-16" style={{ color: "var(--text)", opacity: 0.4 }}>
                  <span className="material-symbols-outlined text-4xl block mb-2">receipt_long</span>
                  No transactions yet
                </td>
              </tr>
            ) : (
              transactions.slice(0, 8).map((trx, i) => {
                const customerName = trx.users?.name ?? "Unknown";
                const eventTitle   = trx.events?.title ?? "Unknown Event";
                const price = trx.final_price ?? trx.total_price ?? 0;

                return (
                  <tr
                    key={trx.id}
                    className="transition-colors cursor-pointer"
                    onClick={() => onRowClick(trx.id)}
                    style={{
                      borderBottom: i !== Math.min(transactions.length, 8) - 1 ? "1px solid var(--border)" : undefined,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = "var(--accent-bg)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                          style={{ background: "var(--accent-bg)", color: "var(--accent)" }}
                        >
                          {customerName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium" style={{ color: "var(--text-h)" }}>
                          {customerName}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm max-w-[200px] truncate" style={{ color: "var(--text)", opacity: 0.7 }}>
                      {eventTitle}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold" style={{ color: "var(--accent)" }}>
                        Rp {price.toLocaleString("id-ID")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={trx.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ===================== MAIN PAGE ===================== */
export default function DashboardOrganizers() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading]           = useState(true);
  const [sidebarOpen, setSidebarOpen]   = useState(false);
  

  /* 2. State untuk mengontrol buka/tutup Modal Voucher Promosi */
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);

    useEffect(() => {
    const init = async () => {
      await refreshUser();
      await fetchDashboardData();
    };
    init();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get("/transactions/organizer");
      setTransactions(res.data.data ?? []);
    } catch (e) {
      console.error("Transactions fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  const totalRevenue = transactions
    .filter(t => t.status === "DONE")
    .reduce((sum, t) => sum + (t.final_price ?? t.total_price ?? 0), 0);

  const totalTickets = transactions
    .filter(t => t.status === "DONE")
    .reduce(
      (sum, t) => sum + t.transaction_items.reduce((s, item) => s + (item.quantity ?? 0), 0),
      0
    );

  const pendingCount = transactions.filter(
    t => t.status === "WAITING_FOR_ADMIN_CONFIRMATION"
  ).length;

  const summaryCards = [
    {
      icon:  "trending_up",
      label: "Total Revenue",
      value: totalRevenue >= 1_000_000
        ? `Rp ${(totalRevenue / 1_000_000).toFixed(1)}M`
        : `Rp ${totalRevenue.toLocaleString("id-ID")}`,
      sub: "From completed orders",
    },
    {
      icon:  "receipt_long",
      label: "Total Transactions",
      value: `${transactions.length}`,
      sub:   "All time",
    },
    {
      icon:  "confirmation_number",
      label: "Tickets Sold",
      value: `${totalTickets}`,
      sub:   "From completed orders",
    },
    {
      icon:  "pending_actions",
      label: "Needs Review",
      value: `${pendingCount}`,
      sub:   "Awaiting confirmation",
    },
  ];

  const statusSummary = [
    { status: "WAITING_FOR_ADMIN_CONFIRMATION" },
    { status: "DONE" },
    { status: "REJECTED" },
    { status: "CANCELED" },
    { status: "EXPIRED" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border)", borderTopColor: "var(--accent)" }}
          />
          <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>Loading dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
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

        {/* BODY */}
        <main className="px-5 py-6 lg:px-8 lg:py-8 max-w-7xl mx-auto space-y-6">
          <div className="sm:hidden flex gap-2">
            <button
              onClick={() => setVoucherModalOpen(true)}
              className="flex-1 py-3 rounded-xl text-sm font-semibold border text-center"
              style={{ borderColor: "var(--accent-border)", color: "var(--accent)", background: "var(--accent-bg)" }}
            >
              Create Voucher
            </button>
            <button
              onClick={() => navigate("/create-event")}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-center"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              + Create Event
            </button>
          </div>

          {/* STATS */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {summaryCards.map((card, i) => <StatCard key={i} {...card} />)}
          </section>

          {/* CONTENT GRID */}
          <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Tabel Utama Tetap Berisi Transaksi Asli Anda */}
            <div className="xl:col-span-2">
              <TransactionTable
                transactions={transactions}
                onRowClick={(id) => navigate(`/organizer/transactions/${id}`)}
              />
            </div>

            {/* Right Panel */}
            <div className="flex flex-col gap-5">
              <div
                className="rounded-2xl p-5"
                style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}
              >
                <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--text-h)" }}>Quick Summary</h3>
                <ul className="flex flex-col gap-3">
                  {[
                    { icon: "payments",     label: `Rp ${totalRevenue.toLocaleString("id-ID")} Revenue` },
                    { icon: "group",        label: `${totalTickets} Tickets Sold` }, 
                    { icon: "receipt_long", label: `${transactions.length} Transactions` },
                    { icon: "pending_actions", label: `${pendingCount} Need Review` },
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: "var(--accent-bg)" }}
                      >
                        <span className="material-symbols-outlined text-[16px]" style={{ color: "var(--accent)" }}>
                          {item.icon}
                        </span>
                      </div>
                      <span className="text-sm" style={{ color: "var(--text-h)" }}>{item.label}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 pt-4" style={{ borderTop: "1px solid var(--border)" }}>
                  <button
                    onClick={() => navigate("/organizer/transactions")}
                    className="w-full py-2.5 rounded-xl text-sm font-medium hover:opacity-80"
                    style={{ border: "1px solid var(--border)", color: "var(--text-h)", background: "transparent" }}
                  >
                    View All Transactions
                  </button>
                </div>
              </div>

              <div
                className="rounded-2xl p-5"
                style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}
              >
                <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--text-h)" }}>Transaction Status</h3>
                <div className="flex flex-col gap-3">
                  {statusSummary.map(({ status }) => {
                    const s     = STATUS_STYLES[status];
                    const count = transactions.filter(t => t.status === status).length;
                    const pct   = transactions.length > 0 ? (count / transactions.length) * 100 : 0;
                    return (
                      <div key={status}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: s.bg, color: s.color }}
                          >
                            {s.label}
                          </span>
                          <span className="text-sm font-semibold" style={{ color: "var(--text-h)" }}>{count}</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, background: s.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </section>
        </main>
      </div>

      {/* 4. Pemanggilan Modal Voucher Secara Mandiri */}
      <CreateVoucherModal 
        isOpen={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
      />
    </div>
  );
}
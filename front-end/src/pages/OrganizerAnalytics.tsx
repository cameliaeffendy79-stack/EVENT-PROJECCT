import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from "../context/AuthContext";


/* ===================== TYPES ===================== */
interface TransactionItem {
  id: number;
  status: string;
  final_price: number;
  total_price: number;
  created_at: string;
  events: { id: number; title: string } | null;
  transaction_items: { quantity: number }[];
}

interface EventStat {
  title: string;
  totalTransactions: number;
  totalTicketsSold: number;
  totalRevenue: number;
}

type RevenueMap = { [key: string]: number };
type GroupedStats = { [key: string]: EventStat };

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
function StatCard({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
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
      <p className="text-2xl font-semibold leading-none" style={{ color: "var(--text-h)", letterSpacing: "-0.5px" }}>
        {value}
      </p>
      {sub && <p className="text-xs" style={{ color: "var(--text)", opacity: 0.5 }}>{sub}</p>}
    </div>
  );
}

/* ===================== MAIN PAGE ===================== */
export default function OrganizerAnalytics() {
   const navigate = useNavigate();
  const { user} = useAuth();
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      const res = await api.get("/transactions/organizer");
      setTransactions(res.data.data ?? []);
    } catch (e) {
      console.error("Analytics fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  const eventStats = useMemo(() => {
    const grouped: GroupedStats = {};
    transactions.forEach((trx) => {
      if (trx.status !== "DONE") return;
      const title = trx.events?.title ?? "Unknown Event";
      if (!grouped[title]) {
        grouped[title] = { title, totalTransactions: 0, totalTicketsSold: 0, totalRevenue: 0 };
      }
      const trxRevenue = trx.final_price ?? trx.total_price ?? 0;
      const trxQuantity = Array.isArray(trx.transaction_items)
        ? trx.transaction_items.reduce((sum, item) => sum + (item.quantity ?? 0), 0)
        : 0;
      grouped[title].totalTransactions += 1;
      grouped[title].totalTicketsSold += trxQuantity;
      grouped[title].totalRevenue += trxRevenue;
    });
    return Object.values(grouped);
  }, [transactions]);

  const topSellingEvents = useMemo(() => {
    return [...eventStats].sort((a, b) => b.totalTicketsSold - a.totalTicketsSold).slice(0, 3);
  }, [eventStats]);

  // PERBAIKAN GRAFIK: Diurutkan berdasarkan tanggal dari lama ke baru
  const chartData = useMemo(() => {
    const map: { [key: string]: number } = {};
    const sorted = [...transactions]
      .filter(t => t.status === "DONE")
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    sorted.forEach(t => {
      const date = new Date(t.created_at).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' });
      map[date] = (map[date] || 0) + (t.final_price ?? t.total_price ?? 0);
    });
    return Object.entries(map).map(([name, revenue]) => ({ name, revenue }));
  }, [transactions]);

  // Top Selling Event (Urutan Berdasarkan Tiket Terbanyak)
  const totalRevenue = useMemo(() => eventStats.reduce((sum, stat) => sum + stat.totalRevenue, 0), [eventStats]);
  const totalTickets = useMemo(() => eventStats.reduce((sum, stat) => sum + stat.totalTicketsSold, 0), [eventStats]);
  const totalSuccessTransactions = useMemo(() => transactions.filter((t) => t.status === "DONE").length, [transactions]);

  if (loading) {

  
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: "var(--accent-border)", borderTopColor: "var(--accent)" }} />
          <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>Loading analytics insights…</p>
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


        {/* MAIN BODY CONTENT */}
        <main className="px-5 py-6 lg:px-8 lg:py-8 max-w-7xl mx-auto space-y-6">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard icon="payments" label="Gross Revenue" value={`Rp ${totalRevenue.toLocaleString("id-ID")}`} sub="Accumulated from DONE orders" />
            <StatCard icon="confirmation_number" label="Tickets Distributed" value={`${totalTickets} Pcs`} sub="Total volume of sold items" />
            <StatCard icon="verified" label="Successful Deals" value={`${totalSuccessTransactions}`} sub="Completed settlement records" />
          </section>

          <div className="rounded-3xl p-8 border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <h3 className="font-semibold mb-6" style={{ color: "var(--text-h)" }}>Revenue Trend (Completed Orders)</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" stroke="var(--text)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `Rp${val / 1000}k`} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', background: 'var(--bg)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} 
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {topSellingEvents.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold" style={{ color: "var(--text-h)" }}>Top Selling Events</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {topSellingEvents.map((event, idx) => (
                  <div key={event.title} className="rounded-2xl overflow-hidden flex flex-col" style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}>
                    <div className="px-4 py-3 border-b flex items-center gap-2" style={{ background: "var(--accent-bg)", borderColor: "var(--border)" }}>
                      <div className="w-5 h-5 rounded-md text-white flex items-center justify-center text-xs font-bold" style={{ background: "var(--accent)" }}>
                        {idx + 1}
                      </div>
                      <h4 className="font-semibold text-sm truncate" style={{ color: "var(--text-h)" }}>{event.title}</h4>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span style={{ color: "var(--text)", opacity: 0.7 }}>Tickets Distributed</span>
                        <span className="font-semibold" style={{ color: "var(--accent)" }}>{event.totalTicketsSold} units</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                        <span style={{ color: "var(--text)", opacity: 0.7 }}>Gross Volume</span>
                        <span className="font-semibold" style={{ color: "var(--text-h)" }}>Rp {event.totalRevenue.toLocaleString("id-ID")}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {eventStats.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold" style={{ color: "var(--text-h)" }}>Performance per Event Breakdown</h3>
              <div className="flex flex-col gap-3">
                {eventStats.map((stat) => (
                  <div key={stat.title} className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                    <div>
                      <h4 className="font-semibold text-sm mb-1" style={{ color: "var(--text-h)" }}>{stat.title}</h4>
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium" style={{ background: "var(--accent-bg)", color: "var(--accent)" }}>
                        <span className="material-symbols-outlined text-[12px]">verified</span>
                        {stat.totalTransactions} Success Bookings
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-6 sm:gap-8 border-t sm:border-t-0 pt-3 sm:pt-0" style={{ borderColor: "var(--border)" }}>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider mb-0.5" style={{ color: "var(--text)", opacity: 0.5 }}>Tickets Sold</p>
                        <p className="text-base font-semibold" style={{ color: "var(--accent)" }}>{stat.totalTicketsSold}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider mb-0.5" style={{ color: "var(--text)", opacity: 0.5 }}>Revenue Capture</p>
                        <p className="text-base font-semibold" style={{ color: "var(--text-h)" }}>Rp {stat.totalRevenue.toLocaleString("id-ID")}</p>
                      </div>
                      <div className="col-span-2 sm:col-span-1 border-t sm:border-t-0 sm:border-l pt-2 sm:pt-0 sm:pl-6" style={{ borderColor: "var(--border)" }}>
                        <p className="text-[10px] font-medium uppercase tracking-wider mb-0.5" style={{ color: "var(--text)", opacity: 0.5 }}>Avg Per Ticket</p>
                        <p className="text-xs font-medium" style={{ color: "var(--text)" }}>
                          {stat.totalTicketsSold > 0 ? `Rp ${Math.round(stat.totalRevenue / stat.totalTicketsSold).toLocaleString("id-ID")}` : "Rp 0"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {eventStats.length === 0 && (
            <div className="rounded-2xl p-16 text-center" style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}>
              <span className="material-symbols-outlined text-4xl block mb-2" style={{ color: "var(--text)", opacity: 0.3 }}>bar_chart</span>
              <h3 className="text-sm font-semibold mb-0.5" style={{ color: "var(--text-h)" }}>No analytics metrics available</h3>
              <p className="text-xs" style={{ color: "var(--text)", opacity: 0.6 }}>Analytics compilation will materialize immediately here as soon as transactions switch to DONE state.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
  }
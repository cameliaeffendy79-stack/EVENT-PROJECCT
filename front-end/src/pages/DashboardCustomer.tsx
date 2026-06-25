import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { getMyCoupons } from "../services/couponService";

/* ===================== TYPES ===================== */
interface Ticket {
  id: number;
  event_id: number;
  name: string;
  price: number;
  quota: number;
  sold: number;
}

interface Voucher {
  id: number;
  code: string;
  discount_amount: number;
  quota: number;
  used_count: number;
}

interface EventData {
  id: number;
  title: string;
  description?: string;
  location?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  images?: string[];
  tickets?: Ticket[];
  vouchers?: Voucher[];
}

interface Transaction {
  id: number;
  status: string;
  quantity?: number;
  total_price?: number;
  final_price?: number;
  created_at?: string;
  events: { id: number; title: string } | null;
}

interface Coupon {
  id: number;
  discount_amount: number;
  expired_at: string;
}

interface NotificationItem {
  id: string;
  type: "transaction" | "event" | "discount";
  title: string;
  description: string;
}

/* ===================== SIDEBAR ===================== */
function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const navItems = [
    { label: "Dashboard",    icon: "dashboard",     path: "/dashboard-customer" },
    { label: "My Events",    icon: "event_upcoming", path: "/my-events-customer" },
    { label: "Transactions", icon: "receipt_long",   path: "/customer/transactions" },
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
              confirmation_number
            </span>
          </div>
          <div>
            <p className="font-semibold text-base leading-tight" style={{ color: "var(--text-h)" }}>
              EventHub
            </p>
            <p className="text-xs" style={{ color: "var(--text)", opacity: 0.6 }}>
              Customer Portal
            </p>
          </div>
        </div>

        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => {
            const isCurrent = window.location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); onClose(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150"
                style={{ 
                  color: isCurrent ? "var(--accent)" : "var(--text)", 
                  background: isCurrent ? "var(--accent-bg)" : "transparent" 
                }}
              >
                <span className="material-symbols-outlined text-[18px]" style={{ color: "var(--accent)" }}>
                  {item.icon}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => { navigate("/events"); onClose(); }}
          className="w-full py-3 rounded-xl text-sm font-semibold mb-2 transition-opacity hover:opacity-90 flex items-center justify-center gap-2 shadow-sm"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          <span className="material-symbols-outlined text-[16px]">explore</span>
          Browse Events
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

/* ===================== EVENT CARD ===================== */
interface EventCardProps {
  event: EventData;
  coupons: Coupon[];
}

function EventCard({ event, coupons }: EventCardProps) {
  const navigate = useNavigate();
  const handleBookTicket = () => { navigate(`/event/${event.id}`); };

  const activeVouchers = event.vouchers?.filter(v => v.quota > v.used_count) || [];
  
  const maxCoupon = coupons.length > 0 
    ? coupons.reduce((max, c) => c.discount_amount > max.discount_amount ? c : max, coupons[0])
    : null;

  return (
    <div
      className="flex flex-col h-full rounded-2xl overflow-hidden transition-all duration-300"
      style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}
    >
      <div className="h-44 overflow-hidden relative">
        <img
          src={event.images?.[0] || "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4"}
          alt={event.title}
          className="w-full h-full object-cover"
        />
        {event.category && (
          <span className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
            style={{ background: "rgba(255,255,255,0.92)", color: "var(--accent)", border: "1px solid var(--accent-border)" }}
          >
            {event.category}
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h4 className="text-base font-bold mb-3" style={{ color: "var(--text-h)" }}>{event.title}</h4>
        <div className="flex flex-col gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: "var(--accent-bg)" }}>
              <span className="material-symbols-outlined text-[13px]" style={{ color: "var(--accent)" }}>location_on</span>
            </div>
            <span className="text-sm truncate" style={{ color: "var(--text)" }}>{event.location}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: "var(--accent-bg)" }}>
              <span className="material-symbols-outlined text-[13px]" style={{ color: "var(--accent)" }}>schedule</span>
            </div>
            <span className="text-sm" style={{ color: "var(--text)" }}>
              {event.start_date ? new Date(event.start_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "-"}
            </span>
          </div>
        </div>

        {/* Container Voucher & Kupon */}
        <div className="flex flex-col gap-2 mb-5">
          {/* Voucher Event */}
          {event.vouchers && event.vouchers.length > 0 && (
            <div
              className="mb-3 p-2 rounded-xl"
              style={{
                background: "rgba(34,197,94,.08)",
                border: "1px solid rgba(34,197,94,.2)",
              }}
            >
              <p className="text-xs font-semibold text-emerald-700">
                🎉 Voucher tersedia
              </p>

              {event.vouchers.map((voucher) => (
                <p
                  key={voucher.id}
                  className="text-[11px]"
                >
                  {voucher.code} - Rp{" "}
                  {voucher.discount_amount.toLocaleString("id-ID")}
                </p>
              ))}
            </div>
          )}

          {/* Kupon Saya */}
          {maxCoupon && (
            <div 
              className="p-2.5 rounded-xl border flex items-center gap-2" 
              style={{ 
                borderColor: "rgba(34,197,94,0.25)", 
                background: "rgba(34,197,94,0.06)" 
              }}
            >
              <span className="material-symbols-outlined text-[16px] text-emerald-600">local_activity</span>
              <p className="text-[11px] font-medium text-emerald-800">
                Hemat <span className="font-bold">Rp {maxCoupon.discount_amount.toLocaleString("id-ID")}</span>
              </p>
            </div>
          )}
        </div>

        <div className="mt-auto pt-4 border-t flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
          <p className="text-sm font-semibold" style={{ color: "var(--accent)" }}>
            Rp {Number(event.tickets?.[0]?.price || 0).toLocaleString("id-ID")}
          </p>
          <button 
            onClick={handleBookTicket} 
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white" 
            style={{ background: "var(--accent)" }}
          >
            Book
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===================== MAIN CUSTOMER DASHBOARD ===================== */
export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [events, setEvents] = useState<EventData[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<EventData[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestedEvents, setSuggestedEvents] = useState<EventData[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [toast, setToast] = useState<{ title: string; description: string } | null>(null);


  useEffect(() => {
    const init = async () => {
      await refreshUser();
      await fetchDashboardData();
      await fetchCoupons();
    };
    init();
  }, []);

  // Search Logic
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      let result = events;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        result = result.filter((e) => 
          e.title.toLowerCase().includes(query) || 
          (e.location?.toLowerCase() || "").includes(query)
        );
      }

      if (selectedCategory) {
        result = result.filter((e) => e.category === selectedCategory);
      }

      if (selectedLocation) {
        result = result.filter((e) => e.location === selectedLocation);
      }

      setFilteredEvents(result);
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, selectedCategory, selectedLocation, events]);


  useEffect(() => {
  if (events.length > 0) {
    // Mengambil 3 event secara acak
    const shuffled = [...events].sort(() => 0.5 - Math.random());
    setSuggestedEvents(shuffled.slice(0, 3));
  }
}, [events]);

  const fetchDashboardData = async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await api.get("/events", { headers: { Authorization: `Bearer ${token}` } });
      const data = res.data.data ?? res.data ?? [];
      setEvents(data);
      setFilteredEvents(data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const fetchCoupons = async () => {
    try { const data = await getMyCoupons(); setCoupons(data ?? []); } catch (e) { console.error(e); }
  };


  useEffect(() => {
    const list: NotificationItem[] = [];
    transactions.forEach(t => list.push({ id: `trx-${t.id}`, type: "transaction", title: "Transaction Update", description: `Order for "${t.events?.title}" is ${t.status}.` }));
    coupons.forEach(c => list.push({ id: `c-${c.id}`, type: "discount", title: "Coupon", description: `Active voucher: Rp ${c.discount_amount}` }));
    setNotifications(list);
  }, [transactions, coupons]);

  const categories = [...new Set(events.map((e) => e.category).filter(Boolean))] as string[];
  const locations = [...new Set(events.map((e) => e.location).filter(Boolean))] as string[];


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border, #cbd5e1)", borderTopColor: "var(--accent, #3b82f6)" }}
          />
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading dashboard…</p>
        </div>
      </div>
    );
  }


  return (
<div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:ml-64">
        <header className="sticky top-0 z-40 flex items-center justify-between px-5 py-4 lg:px-8 border-b" 
                style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <button className="lg:hidden p-2 rounded-xl border" onClick={() => setSidebarOpen(true)}>
            <span className="material-symbols-outlined">menu</span>
          </button>
          
          <h2 className="text-lg font-semibold">Dashboard</h2>

          {/* Container untuk Profile & Notifikasi */}
          <div className="flex items-center gap-4">

            {/* NOTIFICATION */}
            <div className="relative">

              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="p-2 rounded-xl border flex items-center justify-center transition-all"
                style={{
                  background: "var(--bg)",
                  borderColor: "var(--border)",
                  color: "var(--text)",
                }}
              >
                <span className="material-symbols-outlined text-[20px]">
                  notifications
                </span>

                {notifications.length > 0 && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                    style={{ background: "var(--accent)" }}
                  />
                )}
              </button>

              {/* Notification Popup */}
              {notifOpen && (
                <div
                  className="absolute top-full right-0 mt-3 w-80 rounded-2xl shadow-lg border z-50 overflow-hidden"
                  style={{
                    background: "var(--bg)",
                    borderColor: "var(--border)",
                    boxShadow: "var(--shadow)",
                  }}
                >
                  <div
                    className="px-5 py-4 border-b flex items-center justify-between"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <p
                      className="text-sm font-semibold"
                      style={{ color: "var(--text-h)" }}
                    >
                      Notifications
                    </p>

                    <span
                      className="text-[10px] font-bold uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      {notifications.length} New
                    </span>
                  </div>

                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className="px-5 py-4 border-b last:border-0 hover:bg-black/5 transition-colors cursor-pointer"
                          style={{ borderColor: "var(--border)" }}
                        >
                          <p
                            className="text-xs font-bold mb-1"
                            style={{ color: "var(--text-h)" }}
                          >
                            {n.title}
                          </p>

                          <p
                            className="text-xs leading-relaxed"
                            style={{
                              color: "var(--text)",
                              opacity: 0.7,
                            }}
                          >
                            {n.description}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div
                        className="px-5 py-8 text-center text-xs"
                        style={{
                          color: "var(--text)",
                          opacity: 0.5,
                        }}
                      >
                        No new notifications
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* PROFILE BUTTON */}
            <button
              onClick={() => navigate("/customer/profile")}
              className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden border"
              style={{
                background: "var(--accent-bg)",
                borderColor: "var(--border)",
              }}
            >
              {user?.profile_picture ? (
                <img
                  src={`${user.profile_picture}?t=${new Date().getTime()}`}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="font-bold text-sm"
                  style={{ color: "var(--accent)" }}
                >
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              )}
            </button>

          </div>
        </header>

        {/* Main Content yang Benar */}
        <main className="px-5 py-6 lg:px-8 max-w-7xl mx-auto space-y-8">
          
          {/* Filter Section */}
          <section>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="text-sm px-4 py-3 rounded-xl outline-none border"
                style={{ border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-h)" }}
              />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-sm px-4 py-3 rounded-xl outline-none border"
                style={{ border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-h)" }}
              >
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="text-sm px-4 py-3 rounded-xl outline-none border"
                style={{ border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-h)" }}
              >
                <option value="">All Locations</option>
                {locations.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </section>

          {/* Results Section */}
          <section>
            <h3 className="text-base font-semibold mb-6">
              {searchQuery || selectedCategory || selectedLocation ? "Results" : "Available Events"}
            </h3>
            
            {filteredEvents.length === 0 ? (
              <div className="space-y-12">
                {/* Box Pesan Tidak Ditemukan */}
                <div className="text-center py-14 rounded-2xl" style={{ background: "#f8fafc", border: "1.5px dashed var(--border)" }}>
                  <span className="material-symbols-outlined text-5xl block mb-3 opacity-25">search_off</span>
                  <h4 className="text-base font-bold mb-1.5" style={{ color: "var(--text-h)" }}>Event tidak ditemukan</h4>
                  <p className="text-sm opacity-70">Coba kata kunci lain atau lihat rekomendasi di bawah ini.</p>
                </div>

                {/* Section Suggested Events */}
                {suggestedEvents.length > 0 && (
                  <section>
                    <h4 className="text-base font-bold mb-6" style={{ color: "var(--text-h)" }}>
                      Recommended Events
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {suggestedEvents.map((e) => (
                        <EventCard 
                          key={e.id} 
                          event={e} 
                          coupons={coupons} 
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            ) : (
              // Tampilkan hasil pencarian jika ada
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEvents.map((event) => (
                  <EventCard key={event.id} event={event} coupons={coupons} />
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Toast diletakkan di luar div utama agar tetap fixed di layar */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl shadow-xl flex items-start gap-4 border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <div className="p-2 rounded-xl" style={{ background: "var(--accent-bg)" }}>
            <span className="material-symbols-outlined" style={{ color: "var(--accent)" }}>notifications</span>
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold" style={{ color: "var(--text-h)" }}>{toast.title}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text)" }}>{toast.description}</p>
          </div>
          <button onClick={() => setToast(null)} className="ml-4 opacity-50 hover:opacity-100">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
}
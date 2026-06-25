import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import CreateVoucherModal from "../components/CreateVoucherModal";

interface OrganizerReview {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
  users: { name: string; profile_picture?: string };
  events: { title: string };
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

export default function OrganizerReviews() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reviews, setReviews] = useState<OrganizerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      const res = await api.get("/reviews/organizer");
      setReviews(res.data.data);
    } catch (error) {
      console.error("Gagal mengambil review:", error);
    } finally {
      setLoading(false);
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
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading review…</p>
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


        {/* MAIN CONTENT */}
        <main className="px-5 py-8 lg:px-8 max-w-7xl mx-auto">
          <div className="mb-8">
            <h2 className="text-2xl font-bold" style={{ color: "var(--text-h)" }}>Event Reviews</h2>
          </div>

          {loading ? (
            <div className="text-center py-20" style={{ color: "var(--text)" }}>Loading reviews...</div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-20 rounded-2xl border border-dashed" style={{ borderColor: "var(--border)" }}>
              <p style={{ color: "var(--text)", opacity: 0.6 }}>No reviews yet for your events.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((r) => (
              <div key={r.id} className="p-6 rounded-2xl border flex flex-col gap-4" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
                {/* Header Card: User Info */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
                    {r.users.profile_picture ? (
                      <img src={r.users.profile_picture} alt={r.users.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-sm bg-blue-100 text-blue-600">
                        {r.users.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{r.users.name}</p>
                    <p className="text-[10px] uppercase tracking-wider opacity-50 font-bold">
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Event Context & Rating */}
                <div className="bg-slate-50 p-3 rounded-xl">
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Event</p>
                  <p className="text-sm font-bold text-slate-800">{r.events.title}</p>
                  <div className="flex text-yellow-400 mt-1">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className="material-symbols-outlined text-[16px]">
                        {i < r.rating ? "star" : "star_border"}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Comment */}
                <p className="text-sm text-slate-600 leading-relaxed italic">
                  "{r.comment}"
                </p>
              </div>
            ))}
            </div>
          )}
        </main>
      </div>

      <CreateVoucherModal isOpen={voucherModalOpen} onClose={() => setVoucherModalOpen(false)} />
    </div>
  );
}
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import CreateVoucherModal from "../components/CreateVoucherModal";

/* ===================== TYPES ===================== */
interface VoucherItem {
  id: number;
  code: string;
  discount_amount: number;
  quota: number;
  used_count: number;
  start_date: string;
  end_date: string;
  events: {
    id: number;
    title: string;
  } | null;
}

/* ===================== SIDEBAR ===================== */
function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const navItems = [
    { label: "Dashboard",    icon: "dashboard",     path: "/dashboard-organizer" },
    { label: "My Events",    icon: "event",         path: "/my-events" },
    { label: "Vouchers",     icon: "confirmation_number", path: "/organizer/vouchers" },
    { label: "Transactions", icon: "receipt_long",  path: "/organizer/transactions" },
    { label: "Analytics",    icon: "bar_chart",     path: "/organizer/analytics" },
    { label: "Attendees",    icon: "group",         path: "/organizer/attendees" },
    { label: "Reviews",      icon: "reviews",       path: "/organizer/reviews" },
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
          {navItems.map((item) => {
            const isCurrentPath = window.location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); onClose(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150"
                style={{ 
                  color: isCurrentPath ? "var(--accent)" : "var(--text)", 
                  background: isCurrentPath ? "var(--accent-bg)" : "transparent" 
                }}
                onMouseEnter={e => {
                  if(!isCurrentPath) e.currentTarget.style.background = "var(--accent-bg)";
                }}
                onMouseLeave={e => {
                  if(!isCurrentPath) e.currentTarget.style.background = "transparent";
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

/* ===================== VOUCHER TABLE CARD ===================== */
function VoucherTable({ 
  vouchers, 
  onTerminate 
}: { 
  vouchers: VoucherItem[]; 
  onTerminate: (id: number) => void; 
}) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}>
      {/* ... header div tetap sama ... */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {["Code", "Target Event", "Discount", "Usage / Quota", "Validity Period", "Status", "Action"].map((h) => (
                <th key={h} className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text)", opacity: 0.5 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vouchers.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-16" style={{ color: "var(--text)", opacity: 0.4 }}>
                  <span className="material-symbols-outlined text-4xl block mb-2">confirmation_number</span>
                  No vouchers campaign found.
                </td>
              </tr>
            ) : (
              vouchers.map((v, i) => {
                const eventTitle = v.events?.title ?? "Unknown Event";
                const now = new Date();
                const isExpired = new Date(v.end_date) < now;
                const isFull = (v.used_count ?? 0) >= (v.quota ?? 0);
                const isActive = !isExpired && !isFull;

                return (
                  <tr key={v.id} style={{ borderBottom: i !== vouchers.length - 1 ? "1px solid var(--border)" : undefined }}>
                    <td className="px-6 py-4 font-bold text-sm" style={{ color: "var(--accent)" }}>{v.code}</td>
                    <td className="px-6 py-4 text-sm font-medium">{eventTitle}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold" style={{ color: "var(--accent)" }}>
                        Rp {v.discount_amount?.toLocaleString("id-ID") || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm" style={{ color: "var(--text)", opacity: 0.8 }}>
                      <span className="font-semibold" style={{ color: "var(--text-h)" }}>{v.used_count}</span>
                      <span style={{ opacity: 0.5 }}> / {v.quota} Pcs</span>
                    </td>
                    <td className="px-6 py-4 text-xs space-y-0.5" style={{ color: "var(--text)", opacity: 0.7 }}>
                      <div><span className="text-emerald-600 font-medium mr-1">Start:</span>{new Date(v.start_date).toLocaleDateString()}</div>
                      <div><span className="text-rose-600 font-medium mr-1">End:</span>{new Date(v.end_date).toLocaleDateString()}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                        {isActive ? "Active" : "Stopped / Expired"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => onTerminate(v.id)}
                        disabled={!isActive}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold border"
                        style={{ opacity: isActive ? 1 : 0.4, cursor: isActive ? "pointer" : "not-allowed" }}
                      >
                        Terminate
                      </button>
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

/* ===================== MAIN MANAGE VOUCHERS PAGE ===================== */
export default function ManageVouchers() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchOrganizerVouchers();
  }, []);

  const fetchOrganizerVouchers = async () => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const res = await api.get("/vouchers/organizer/vouchers", { headers });
      setVouchers(res.data.data ?? []);
    } catch (err) {
      console.error("Failed to fetch vouchers:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleTerminateVoucher = async (voucherId: number) => {
    const confirmClose = window.confirm("Are you sure you want to stop this voucher promotion immediately?");
    if (!confirmClose) return;

    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      await api.patch(`/vouchers/${voucherId}/terminate`, {}, { headers });
      alert("Voucher has been disabled!");
      fetchOrganizerVouchers(); // Reload list data
    } catch (err) {
      console.error("Failed to stop voucher:", err);
      alert("Error stopping voucher");
    }
  };

    const filteredVouchers = vouchers.filter((v) =>
    v.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.events?.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border)", borderTopColor: "var(--accent)" }}
          />
          <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>Loading voucher…</p>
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
            <h2 className="text-lg font-semibold leading-tight" style={{ color: "var(--text-h)" }}>Vouchers Management</h2>
            <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>
              Create discount rewards and monitor active campaign codes
            </p>
          </div>

          <p className="lg:hidden text-base font-semibold" style={{ color: "var(--text-h)" }}>Vouchers</p>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setVoucherModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-all duration-150"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Create Voucher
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
          <div className="sm:hidden">
            <button
              onClick={() => setVoucherModalOpen(true)}
              className="w-full py-3 rounded-xl text-sm font-semibold text-center"
              style={{ background: "var(--accent)", color: "#fff" }}
            >
              + Create Voucher Campaign
            </button>
          </div>

          <div className="flex justify-between items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-gray-400 text-[18px]">search</span>
            <input
              type="text"
              placeholder="Search by code or event title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[var(--border)] bg-transparent outline-none text-sm"
              style={{ color: "var(--text-h)" }}
            />
          </div>
        </div>

          {/* VOUCHER LIST GRID SECTION */}
          <section className="grid grid-cols-1">
            <VoucherTable 
              vouchers={filteredVouchers}
              onTerminate={handleTerminateVoucher} 
            />
          </section>
        </main>
      </div>

      {/* COMPONENT MODAL DARI FILE SEBELUMNYA */}
      <CreateVoucherModal 
        isOpen={voucherModalOpen}
        onClose={() => {
          setVoucherModalOpen(false);
          fetchOrganizerVouchers(); // Refresh list data setelah modal ditutup
        }}
      />
    </div>
  );
}
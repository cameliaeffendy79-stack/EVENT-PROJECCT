import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ReviewModal from "../components/reviews/ReviewModal";


/* ===================== TYPES ===================== */
interface Transaction {
  id: number;
  quantity?: number;
  total_price?: number;
  status?: string;
  created_at?: string;
  events?: {
  id: number;
  title?: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  image?: string;
  images?: string[];
};
}


const statusColor = (status?: string) => {
  switch (status?.toUpperCase()) {
    case "ACCEPTED": return "bg-green-100 text-green-700";
    case "PENDING": return "bg-yellow-100 text-yellow-700";
    case "CANCELLED": return "bg-red-100 text-red-700";
    default: return "bg-gray-100 text-gray-600";
  }
};

function InvoiceModal({ t, onClose }: { t: Transaction; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}>
      <div className="w-full max-w-md rounded-3xl p-6 shadow-2xl" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold" style={{ color: "var(--text-h)" }}>Invoice #{t.id}</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100"><span className="material-symbols-outlined">close</span></button>
        </div>
        
        <div className="space-y-4 mb-6">
          <div className="flex justify-between"><span className="opacity-60">Event</span><span className="font-semibold">{t.events?.title}</span></div>
          <div className="flex justify-between"><span className="opacity-60">Status</span><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColor(t.status)}`}>{t.status}</span></div>
          <div className="flex justify-between"><span className="opacity-60">Tickets</span><span>{t.quantity}</span></div>
          <div className="flex justify-between font-bold text-lg border-t pt-4" style={{ borderColor: "var(--border)" }}>
            <span>Total</span><span style={{ color: "var(--accent)" }}>Rp {t.total_price?.toLocaleString("id-ID")}</span>
          </div>
        </div>
        
        <button onClick={onClose} className="w-full py-3 rounded-xl font-semibold text-white" style={{ background: "var(--accent)" }}>Close Invoice</button>
      </div>
    </div>
  );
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

/* ===================== CARD ===================== */

function TransactionCard({ t, onDetails, onReview  }:
     {
        t: Transaction;
        onDetails: (t: Transaction) => void;
        onReview: (t: Transaction) => void;
      }) {
       
      const isEventFinished = t.events?.end_date ? new Date() > new Date(t.events.end_date) : false;   
       return (
        <div className="rounded-2xl overflow-hidden flex flex-col h-full" style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}>
          <div className="h-44 overflow-hidden relative">
            <img
              src={
                t.events?.images?.[0] ??
                t.events?.image ??
                "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4"
              }
              alt={t.events?.title || "Event"}
              className="w-full h-full object-cover"
            />
            <span
              className={`absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${statusColor(
                t.status
              )}`}
            >
              {t.status}
            </span>
          </div>
          <div className="p-5 flex flex-col flex-1">
            <h4
              className="text-base font-bold mb-3"
              style={{ color: "var(--text-h)" }}
            >{t.events?.title || "Untitled Event"}</h4>
            <div className="space-y-2 mb-6 opacity-80 text-sm" style={{ color: "var(--text)" }}>
              <div className="flex items-center gap-2"><span className="material-symbols-outlined text-sm">location_on</span> {t.events?.location || "-"}</div>
              <div className="flex items-center gap-2"><span className="material-symbols-outlined text-sm">confirmation_number</span> {t.quantity} ticket{(t.quantity ?? 0) > 1 ? "s" : ""}</div>
            </div>
            <div className="mt-auto flex items-center justify-between pt-6 border-t" style={{ borderColor: "var(--border)" }}>
              <div>
                <p className="text-[10px] uppercase font-bold opacity-40">Total Payment</p>
                <p className="text-sm font-bold" style={{ color: "var(--accent)" }}>Rp {t.total_price?.toLocaleString("id-ID") ?? "0"}</p>
              </div>

              <div className="flex gap-2">
              {t.status === 'DONE' && isEventFinished && (
                <button
                  onClick={() => onReview(t)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold"
                  style={{ border: "1px solid var(--accent)", color: "var(--accent)" }}
                >
                  Review
                </button>
              )}
                <button
                  onClick={() => onDetails(t)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-white"
                  style={{ background: "var(--accent)" }}
                >
                  Details
                </button>
                </div>

              
   
            </div>
          </div>
        </div>
      );
    }

/* ===================== MAIN ===================== */
export default function MyEventCustomer() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<Transaction | null>(null);
  const [myReviews, setMyReviews] = useState<any[]>([]);
  const [reviewEvent, setReviewEvent] = useState<Transaction | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const { user } = useAuth();
  const navigate = useNavigate();

      useEffect(() => {
      fetch("http://localhost:5000/transactions/my-transactions", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      })
        .then((res) => res.json())
        .then((data) => {
          const trx: Transaction[] = data.data || [];

          setTransactions(trx);
        })
        .catch((err) => {
          console.error(err);
        })
        .finally(() => {
          setLoading(false);
        });
    }, []);

    useEffect(() => {
  fetch("http://localhost:5000/reviews/me", {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
  })
  .then(res => res.json())
  .then(data => setMyReviews(data.data || []));
}, []);

    if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border, #cbd5e1)", borderTopColor: "var(--accent, #3b82f6)" }}
          />
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading My events…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {reviewEvent && (
      <ReviewModal
        eventId={reviewEvent.events!.id}
        eventTitle={reviewEvent.events!.title || "Event"}
        // MENCARI REVIEW: Apakah user sudah pernah review event ini?
        existingReview={myReviews.find(r => r.event_id === reviewEvent.events!.id)}
        onClose={() => setReviewEvent(null)}
        onSuccess={() => {
          // Refresh list review setelah aksi sukses
          fetch("http://localhost:5000/reviews/me", {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
          })
          .then(res => res.json())
          .then(data => setMyReviews(data.data || []));
          
          setReviewEvent(null);
        }}
      />
    )}

    {selectedInvoice && (
      <InvoiceModal t={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    )}
      <div className="lg:ml-64">
        <header className="sticky top-0 z-40 flex items-center justify-between 
                px-5 py-4 lg:px-8 border-b" style={{ background: "var(--bg)", 
                borderColor: "var(--border)" }}>
          <button className="lg:hidden p-2 rounded-xl border" onClick={() => setSidebarOpen(true)}>
            <span className="material-symbols-outlined">menu</span>
            </button>
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-h)" }}>My Events</h2>
          <button
              onClick={() => navigate("/customer/profile")}
              className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden border"
              style={{
                background: "var(--accent-bg)",
                borderColor: "var(--border)"
              }}
            >
              {user?.profile_picture ? (
                <img
                  src={`${user.profile_picture}?t=${Date.now()}`}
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
        </header>

        <main className="px-5 py-6 lg:px-8 max-w-7xl mx-auto">
            {transactions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {transactions.map((t) => (
                  <TransactionCard
                    key={t.id}
                    t={t}
                    onDetails={setSelectedInvoice}
                    onReview={setReviewEvent}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <span className="material-symbols-outlined text-5xl opacity-30">
                  event_busy
                </span>

                <p
                  className="mt-4 text-sm"
                  style={{ color: "var(--text)" }}
                >
                  You haven't joined any event yet
                </p>
              </div>
            )}
          </main>
      </div>
      </div>
   
  );
}
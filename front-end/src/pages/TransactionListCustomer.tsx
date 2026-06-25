import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api"; 
import { useAuth } from "../context/AuthContext";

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

/* ===================== MAIN COMPONENT ===================== */
export default function TransactionListCustomer() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);


        const STATUS_STYLES: Record<
        string,
        { bg: string; color: string }
      > = {
        WAITING_FOR_PAYMENT: {
          bg: "rgba(245,158,11,0.15)",
          color: "#d97706",
        },
        WAITING_FOR_ADMIN_CONFIRMATION: {
          bg: "rgba(59,130,246,0.15)",
          color: "#2563eb",
        },
        DONE: {
          bg: "rgba(34,197,94,0.15)",
          color: "#16a34a",
        },
        REJECTED: {
          bg: "rgba(239,68,68,0.15)",
          color: "#dc2626",
        },
        EXPIRED: {
          bg: "rgba(107,114,128,0.15)",
          color: "#6b7280",
        },
        CANCELED: {
          bg: "rgba(107,114,128,0.15)",
          color: "#6b7280",
        },
      };

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const { data } = await api.get("/transactions/my-transactions");
        setTransactions(data.data || []);
      } catch (error) {
        console.error("Failed to fetch transactions:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border, #cbd5e1)", borderTopColor: "var(--accent, #3b82f6)" }}
          />
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading transaction…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:ml-64">
        <header className="sticky top-0 z-40 flex items-center justify-between px-5 py-4 lg:px-8 border-b" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <button className="lg:hidden p-2 rounded-xl border" onClick={() => setSidebarOpen(true)}><span className="material-symbols-outlined">menu</span></button>
          <h2 className="text-lg font-semibold">My Transactions
          </h2>
        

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
          <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: "var(--bg)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow)",
        }}
      >
  <div className="overflow-x-auto">
      {loading ? (
        <div
          className="p-12 text-center"
          style={{ color: "var(--text)" }}
        >
          Loading transactions...
        </div>
      ) : transactions.length === 0 ? (
        <div className="p-12 text-center">
          <span
            className="material-symbols-outlined text-5xl block mb-3 opacity-30"
            style={{ color: "var(--text)" }}
          >
            receipt_long
          </span>

          <p
            className="font-semibold"
            style={{ color: "var(--text-h)" }}
          >
            No Transactions Yet
          </p>

          <p
            className="text-sm mt-1"
            style={{
              color: "var(--text)",
              opacity: 0.6,
            }}
          >
            Start booking events to see your transactions.
          </p>
        </div>
      ) : (
        <table className="w-full text-left">
          <thead
            style={{
              background: "var(--accent-bg)",
              borderBottom:
                "1px solid var(--border)",
            }}
          >
            <tr>
              <th className="px-6 py-4 text-xs font-semibold uppercase">
                ID
              </th>

              <th className="px-6 py-4 text-xs font-semibold uppercase">
                Event
              </th>

              <th className="px-6 py-4 text-xs font-semibold uppercase">
                Status
              </th>

              <th className="px-6 py-4 text-xs font-semibold uppercase">
                Action
              </th>
            </tr>
          </thead>

          <tbody>
            {transactions.map((t) => {
              const style =
                STATUS_STYLES[t.status] || {
                  bg: "var(--accent-bg)",
                  color: "var(--accent)",
                };

              return (
                <tr
                  key={t.id}
                  style={{
                    borderBottom:
                      "1px solid var(--border)",
                  }}
                >
                  <td
                    className="px-6 py-4"
                    style={{
                      color: "var(--text-h)",
                    }}
                  >
                    #{t.id}
                  </td>

                  <td
                    className="px-6 py-4 font-medium"
                    style={{
                      color: "var(--text-h)",
                    }}
                  >
                    {t.events?.title ||
                      "Unknown Event"}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className="px-3 py-1 rounded-full text-xs font-semibold"
                      style={{
                        background: style.bg,
                        color: style.color,
                      }}
                    >
                      {t.status?.replace(
                        /_/g,
                        " "
                      )}
                    </span>
                  </td>

              <td className="px-6 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  {t.status === "WAITING_FOR_PAYMENT" && (
                    <button
                      onClick={() =>
                        navigate(`/transaction/${t.id}`)
                      }
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-white"
                      style={{
                        background: "#f59e0b",
                      }}
                    >
                      Continue Payment
                    </button>
                  )}

                  <button
                    onClick={() =>
                      navigate(
                        `/customer/transaction-detail/${t.id}`
                      )
                    }
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-white"
                    style={{
                      background: "var(--accent)",
                    }}
                  >
                    Details
                  </button>
                </div>
              </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
    </div>
  </main>
</div>
</div>
);
}
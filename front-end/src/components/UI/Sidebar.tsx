// Sidebar.tsx — shared across all organizer pages
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const NAV_ITEMS = [
  { label: "Dashboard",    icon: "dashboard",    path: "/dashboard-organizer" },
  { label: "My Events",    icon: "event",         path: "/my-events" },
  { label: "Transactions", icon: "receipt_long",  path: "/organizer/transactions" },
  { label: "Analytics",    icon: "bar_chart",     path: "/organizer/analytics" },
  { label: "Attendees",    icon: "group",         path: "/organizer/attendees" },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const go = (path: string) => { navigate(path); onClose(); };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-20 lg:hidden"
          style={{ background: "rgba(0,0,0,0.25)", backdropFilter: "blur(4px)" }}
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed left-0 top-0 h-screen w-64 flex flex-col px-5 py-7 z-30 transition-transform duration-300
          ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
        style={{ background: "var(--bg)", borderRight: "1px solid var(--border)" }}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 mb-10 px-1">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "var(--accent-bg)", border: "1px solid var(--accent-border)" }}>
            <span className="material-symbols-outlined" style={{ color: "var(--accent)", fontSize: 18 }}>calendar_month</span>
          </div>
          <div>
            <p className="text-sm font-semibold leading-none" style={{ color: "var(--text-h)" }}>EventHub</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text)", opacity: 0.5 }}>Organizer</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => go(item.path)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left"
                style={{
                  background: active ? "var(--accent-bg)" : "transparent",
                  color: active ? "var(--accent)" : "var(--text)",
                  borderLeft: active ? `2px solid var(--accent)` : "2px solid transparent",
                }}
              >
                <span className="material-symbols-outlined text-[18px]"
                  style={{ color: active ? "var(--accent)" : "var(--text)", opacity: active ? 1 : 0.6 }}>
                  {item.icon}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="flex flex-col gap-2 mt-6">
          <button
            onClick={() => go("/create-event")}
            className="w-full py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 flex items-center justify-center gap-2"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Create Event
          </button>
          <button
            onClick={() => { logout(); navigate("/login"); }}
            className="w-full py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2"
            style={{ border: "1px solid var(--border)", color: "var(--text)", background: "transparent" }}
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            Log out
          </button>
        </div>
      </aside>
    </>
  );
}

// Top header used across pages
interface PageHeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
  action?: React.ReactNode;
}

export function PageHeader({ title, subtitle, onMenuClick, action }: PageHeaderProps) {
  return (
    <header
      className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 lg:px-8"
      style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)" }}
    >
      <button
        className="lg:hidden p-2 rounded-xl"
        style={{ border: "1px solid var(--border)" }}
        onClick={onMenuClick}
      >
        <span className="material-symbols-outlined text-[20px]" style={{ color: "var(--text)" }}>menu</span>
      </button>

      <div className="hidden lg:block">
        <p className="text-base font-semibold leading-tight" style={{ color: "var(--text-h)" }}>{title}</p>
        {subtitle && <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>{subtitle}</p>}
      </div>

      <p className="lg:hidden text-base font-semibold" style={{ color: "var(--text-h)" }}>{title}</p>

      {action && <div>{action}</div>}
    </header>
  );
}

// Reusable stat card
export function StatCard({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl p-5 flex flex-col gap-3"
      style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--text)", opacity: 0.55 }}>{label}</p>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "var(--accent-bg)" }}>
          <span className="material-symbols-outlined text-[16px]" style={{ color: "var(--accent)" }}>{icon}</span>
        </div>
      </div>
      <p className="text-2xl font-semibold" style={{ color: "var(--text-h)", letterSpacing: "-0.5px" }}>{value}</p>
      {sub && <p className="text-xs" style={{ color: "var(--text)", opacity: 0.45 }}>{sub}</p>}
    </div>
  );
}

// Status badge
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    ACCEPTED: { bg: "rgba(34,197,94,0.12)", color: "#16a34a" },
    DONE:     { bg: "rgba(34,197,94,0.12)", color: "#16a34a" },
    PENDING:  { bg: "rgba(234,179,8,0.12)",  color: "#b45309" },
    REJECTED: { bg: "rgba(239,68,68,0.12)",  color: "#dc2626" },
  };
  const s = map[status?.toUpperCase()] ?? { bg: "var(--accent-bg)", color: "var(--accent)" };
  return (
    <span className="px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: s.bg, color: s.color }}>
      {status}
    </span>
  );
}

// Page shell
export function PageShell({ children, sidebarOpen, setSidebarOpen }: {
  children: React.ReactNode;
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
}) {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:ml-64">{children}</div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import CreateVoucherModal from "../components/CreateVoucherModal";



interface Ticket {
  id: number;
  event_id: number;
  name: string;
  price: number;
  quota: number;
  sold: number;
}

interface EventItem {
  id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  location: string;
  category: string;
  venue_name: string;
  images?: string;
  image_url?: string;
  thumbnail?: string;
}

interface EventData {
  id: number;
  title: string;
  description?: string;
  location?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  images?: string | string[];
  venue_name: string;
}

/* ===================== SIDEBAR ===================== */
function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const navItems = [
    { label: "Dashboard",    icon: "dashboard",     path: "/dashboard-organizer" },
    { label: "My Events",    icon: "event",         path: "/events/my-events" },
    { label: "Vouchers",     icon: "confirmation_number", path: "/organizer/vouchers" },
    { label: "Transactions", icon: "receipt_long",  path: "/organizer/transactions" },
    { label: "Analytics",    icon: "bar_chart",     path: "/organizer/analytics" },
    { label: "Attendees",    icon: "group",         path: "/organizer/attendees" },
    { label: "Reviews",      icon: "reviews",             path: "/organizer/reviews" },
  ];

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-20 lg:hidden" style={{ background: "rgba(0,0,0,0.3)", backdropFilter: "blur(2px)" }} onClick={onClose} />
      )}
      <aside
        style={{ background: "var(--bg)", borderRight: "1px solid var(--border)" }}
        className={`fixed left-0 top-0 h-screen w-64 flex flex-col px-5 py-7 z-30 transition-transform ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "var(--accent-bg)", border: "1px solid var(--accent-border)" }}>
            <span className="material-symbols-outlined" style={{ color: "var(--accent)", fontSize: 20 }}>calendar_month</span>
          </div>
          <div>
            <p className="font-semibold text-base leading-tight" style={{ color: "var(--text-h, #0f172a)" }}>EventHub<span style={{ color: "var(--accent, #3b82f6)" }}>.com</span></p>
            <p className="text-xs" style={{ color: "var(--text)", opacity: 0.6 }}>Organizer Portal</p>
          </div>
        </div>
        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => (
            <button key={item.path} onClick={() => { navigate(item.path); onClose(); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all" style={{ color: "var(--text)" }}>
              <span className="material-symbols-outlined text-[18px]" style={{ color: "var(--accent)" }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <button onClick={() => { navigate("/create-event"); onClose(); }} className="w-full py-3 rounded-xl text-sm font-semibold mb-2" style={{ background: "var(--accent)", color: "#fff" }}>+ Create Event</button>
        <button onClick={() => { logout(); navigate("/login"); }} className="w-full py-2.5 rounded-xl text-sm font-medium border" style={{ color: "var(--text)", borderColor: "var(--border)" }}>Log out</button>
      </aside>
    </>
  );
}

/* ===================== EVENT CARD ===================== */
function EventCard({ event, onEdit, onDelete }: { event: EventItem; onEdit: () => void; onDelete: () => void }) {
  const startDate = new Date(event.start_date);
  const endDate = new Date(event.end_date);
  const eventImage = event.images || event.image_url || event.thumbnail || "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=600&q=80";

  return (
    <div className="rounded-2xl border overflow-hidden flex flex-col shadow-sm" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
      <div className="h-44 w-full bg-slate-100 relative overflow-hidden">
        <img
         src={event.images?.[0] || "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4"}  alt={event.title} className="w-full h-full object-cover" />
        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-bold bg-white/90 text-blue-600 shadow-sm backdrop-blur-sm uppercase">{event.category}</span>
      </div>
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <h4 className="font-bold text-base line-clamp-1 mb-1" style={{ color: "var(--text-h)" }}>{event.title}</h4>
          <p className="text-xs line-clamp-2 min-h-[32px]" style={{ color: "var(--text)", opacity: 0.6 }}>{event.description}</p>
        </div>
        <div className="space-y-2 border-t pt-3 text-xs" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
          <div className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px]" style={{ color: "var(--accent)" }}>calendar_today</span>
          <span className="font-medium">{startDate.toLocaleDateString("id-ID", { dateStyle: "medium" })} {startDate.toDateString() !== endDate.toDateString() && ` - ${endDate.toLocaleDateString("id-ID", { dateStyle: "medium" })}`}</span></div>
          <div className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px]" style={{ color: "var(--accent)" }}>location_on</span><span className="truncate font-medium">{event.location}</span></div>
          <div className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px]" style={{ color: "var(--accent)" }}>business</span><span className="truncate font-medium">{event.venue_name}</span></div>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button onClick={onEdit} className="flex-1 py-2 text-xs font-semibold text-center border rounded-xl" style={{ borderColor: "var(--border)", color: "var(--text-h)" }}>Edit</button>
          <button onClick={onDelete} className="px-3 py-2 text-xs font-semibold text-red-600 border border-red-100 bg-red-50/50 rounded-xl">Delete</button>
        </div>
      </div>
    </div>
  );
}

/* ===================== MAIN PAGE ===================== */
export default function EventListOrganizer() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [filteredEvents, setFilteredEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");

  useEffect(() => {
  fetchEvents(); 
}, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let result = [...events];
    if (debouncedSearch)
      result = result.filter((e) =>
        e.title.toLowerCase().includes(debouncedSearch.toLowerCase())
      );
    if (selectedCategory) result = result.filter((e) => e.category === selectedCategory);
    if (selectedLocation) result = result.filter((e) => e.location === selectedLocation);
    setFilteredEvents(result);
  }, [events, debouncedSearch, selectedCategory, selectedLocation]);

  

  

  const fetchEvents = async () => {
    const token = localStorage.getItem("token");
    try {
      const response = await api.get("/events/my-events", { headers: { Authorization: `Bearer ${token}` } });
      setEvents(response.data.data ?? []);
    } catch (error) { console.error("Error fetching events:", error); } finally { setLoading(false); }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      await api.delete(`/events/${id}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setEvents((prev) => prev.filter((event) => event.id !== id));
    } catch (error) { console.error("Failed to delete event:", error); }
  };

  const categories = [...new Set(events.map((e) => e.category).filter(Boolean))] as string[];
  const locations  = [...new Set(events.map((e) => e.location).filter(Boolean))] as string[];
  const suggestedEvents = [...events].sort(() => 0.5 - Math.random()).slice(0, 3);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border, #cbd5e1)", borderTopColor: "var(--accent, #3b82f6)" }}
          />
          <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>Loading events…</p>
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

        <main className="px-5 py-6 lg:px-8 max-w-7xl mx-auto">    
          <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="text-sm px-4 py-3 rounded-xl outline-none transition-all duration-150"
              style={{ border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-h)" }}
              onFocus={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.boxShadow = "0 0 0 3px var(--accent-bg)"; }}
              onBlur={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "none"; }}
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-sm px-4 py-3 rounded-xl outline-none"
              style={{ border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-h)" }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="text-sm px-4 py-3 rounded-xl outline-none"
              style={{ border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-h)" }}
            >
              <option value="">All Locations</option>
              {locations.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {/* Grid atau empty state */}
        {filteredEvents.length === 0 ? (
          <div className="space-y-8">
            <div className="text-center py-14 rounded-2xl" style={{ background: "#f8fafc", border: "1.5px dashed var(--border)" }}>
              <span className="material-symbols-outlined text-5xl block mb-3" style={{ color: "var(--text)", opacity: 0.25 }}>search_off</span>
              <h4 className="text-base font-bold mb-1.5" style={{ color: "var(--text-h)" }}>Event tidak ditemukan</h4>
              <p className="text-sm" style={{ color: "var(--text)" }}>Tidak ada event yang sesuai dengan pencarianmu.</p>
            </div>

            {suggestedEvents.length > 0 && (
              <>
                <h4 className="text-base font-bold" style={{ color: "var(--text-h)" }}>Recommended Events</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {suggestedEvents.map((e) => (
                    <EventCard 
                      key={e.id} 
                      event={e} 
                      onEdit={() => navigate(`/edit-event/${e.id}`)} 
                      onDelete={() => handleDelete(e.id)} 
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((e) => (
              <EventCard 
                key={e.id} 
                event={e as EventItem} // Cast agar sesuai dengan props EventCard
                onEdit={() => navigate(`/edit-event/${e.id}`)} 
                onDelete={() => handleDelete(e.id)} 
              />
            ))}
          </div>
        )}
      </main>
    </div>
      <CreateVoucherModal isOpen={voucherModalOpen} onClose={() => setVoucherModalOpen(false)} />
    </div>

    
  );
}
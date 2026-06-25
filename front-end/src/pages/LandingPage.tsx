import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";

interface Ticket {
  id: number;
  event_id: number;
  name: string;
  price: number;
  quota: number;
  sold: number;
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
}

interface Review {
  id: number;
  rating: number;
  comment: string;
  users: {
    name: string;
    profile_picture?: string;
  };
}

/* ===================== NAVBAR ===================== */
function PublicTopNavbar() {
  const navigate = useNavigate();

  return (
    <header
      className="w-full sticky top-0 z-40 flex justify-between items-center px-8 h-16"
      style={{
        background: "rgba(255,255,255,0.85)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid var(--border)",
        boxShadow: "0 1px 12px rgba(0,0,0,0.05)",
      }}
    >
      {/* Brand — mirrors sidebar brand block */}
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "var(--accent-bg)", border: "1px solid var(--accent-border)" }}
        >
          <span
            className="material-symbols-outlined"
            style={{ color: "var(--accent)", fontSize: 18 }}
          >
            calendar_month
          </span>
        </div>
        <div>
          <p className="font-semibold text-sm leading-tight" style={{ color: "var(--text-h)" }}>
            EventHub
          </p>
          <p className="text-[10px]" style={{ color: "var(--text)", opacity: 0.6 }}>
            Discover Events
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate("/login")}
          className="text-sm font-semibold px-4 py-2 rounded-xl transition-all duration-150"
          style={{ color: "var(--text)", background: "transparent", border: "none" }}
          onMouseEnter={e => (e.currentTarget.style.background = "var(--accent-bg)")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
        >
          Login
        </button>
        <button
          onClick={() => navigate("/register")}
          className="text-sm font-bold px-5 py-2.5 rounded-xl transition-opacity hover:opacity-90 active:scale-95"
          style={{
            background: "var(--accent)",
            color: "#fff",
            border: "none",
            boxShadow: "0 2px 8px rgba(99,102,241,0.25)",
          }}
        >
          Register
        </button>
      </div>
    </header>
  );
}

/* ===================== EVENT CARD ===================== */
function EventCard({ event }: { event: EventData }) {
  const navigate = useNavigate();

  const handleBookTicket = () => {
    alert("Silakan login terlebih dahulu untuk melakukan booking ticket.");
    navigate("/login");
  };

  return (
    <div
      className="flex flex-col h-full rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: "var(--bg)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow)",
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 8px 32px rgba(0,0,0,0.08)";
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = "var(--shadow)";
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
      }}
    >
      {/* Image */}
      <div className="h-44 overflow-hidden relative">
        <img
          src={
              event.images?.[0] ||
              "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4"}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Category badge over image */}
        {event.category && (
          <span
            className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
            style={{
              background: "rgba(255,255,255,0.92)",
              color: "var(--accent)",
              border: "1px solid var(--accent-border)",
            }}
          >
            {event.category}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-5 flex flex-col flex-1">
        <h4 className="text-base font-bold mb-3" style={{ color: "var(--text-h)" }}>
          {event.title}
        </h4>

        <div className="flex flex-col gap-2 mb-5">
          <div className="flex items-center gap-2.5">
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "var(--accent-bg)" }}
            >
              <span className="material-symbols-outlined text-[13px]" style={{ color: "var(--accent)" }}>
                location_on
              </span>
            </div>
            <span className="text-sm" style={{ color: "var(--text)" }}>
              {event.location}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "var(--accent-bg)" }}
            >
              <span className="material-symbols-outlined text-[13px]" style={{ color: "var(--accent)" }}>
                schedule
              </span>
            </div>
            <span className="text-sm" style={{ color: "var(--text)" }}>
              {event.start_date
                ? new Date(event.start_date).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : "-"}
            </span>
          </div>
        </div>

        

        {/* Footer */}
        <div
          className="mt-auto pt-4 flex items-center justify-between"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <div>
            <p
              className="text-[10px] uppercase tracking-wider font-bold mb-0.5"
              style={{ color: "var(--text)", opacity: 0.5 }}
            >
              Ticket Price
            </p>
            <p className="text-sm font-bold" style={{ color: "var(--accent)" }}>
              Rp {
                  Number(event.tickets?.[0]?.price || 0)
                    .toLocaleString("id-ID")}  
            </p>

            <p className="text-xs text-slate-500">
              Sisa {
                (event.tickets?.[0]?.quota || 0) -
                (event.tickets?.[0]?.sold || 0)
              } tiket
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/event/${event.id}`)}
              className="text-sm font-semibold px-3.5 py-2 rounded-xl transition-all duration-150"
              style={{
                border: "1px solid var(--accent-border)",
                color: "var(--accent)",
                background: "transparent",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--accent-bg)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              Detail
            </button>
            <button
              onClick={handleBookTicket}
              className="text-sm font-bold px-3.5 py-2 rounded-xl transition-opacity hover:opacity-90"
              style={{
                background: "var(--accent)",
                color: "#fff",
                border: "none",
                boxShadow: "0 2px 6px rgba(99,102,241,0.2)",
              }}
            >
              Book Ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReviewSection({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return null;

  return (
    <section className="py-20 px-8 max-w-7xl mx-auto">
      <h3 className="text-2xl font-bold mb-8 text-center" style={{ color: "var(--text-h)" }}>
        Apa Kata Mereka?
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {reviews.map((r) => (
          <div key={r.id} className="p-6 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold" style={{ color: "var(--accent)" }}>
                {/* FIX: Add optional chaining and fallback for the name */}
                {r.users?.name?.charAt(0).toUpperCase() || "?"}
              </div>
              <div>
                {/* FIX: Add optional chaining and fallback for the name */}
                <p className="font-bold text-sm">{r.users?.name || "Anonymous"}</p>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="material-symbols-outlined text-sm" style={{
                       color: i < r.rating ? "#FFD700" : "var(--border)",
                      fontVariationSettings: i < r.rating ? '"FILL" 1' : '"FILL" 0'
                    }}>
                      star
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <p className="text-sm opacity-80 italic">"{r.comment}"</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ===================== MAIN PAGE ===================== */
export default function LandingPage() {
  const [events, setEvents] = useState<EventData[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<EventData[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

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

  const fetchReviews = async () => {
  try {
    const res = await api.get("/reviews/latest?limit=3"); 
    setReviews(res.data.data || []);
  } catch (e) {
    console.error("Gagal mengambil ulasan", e);
  }
};

  useEffect(() => { fetchPublicEvents();
    fetchReviews();
   }, []);

  

  const fetchPublicEvents = async () => {
    try {
      const res = await api.get("/events");
      const data = res.data.data ?? res.data ?? [];
      setEvents(data);
      setFilteredEvents(data);
    } catch (e) {
      console.error("Public events fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  const categories = [...new Set(events.map((e) => e.category).filter(Boolean))] as string[];
  const locations  = [...new Set(events.map((e) => e.location).filter(Boolean))] as string[];
  const suggestedEvents = [...events].sort(() => 0.5 - Math.random()).slice(0, 3);

  /* ── Loading ── */
  if (loading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-3"
        style={{ background: "var(--bg)" }}
      >
        <div
          className="w-10 h-10 rounded-full border-2 animate-spin"
          style={{ borderColor: "var(--accent-border)", borderTopColor: "var(--accent)" }}
        />
        <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>
          Loading extraordinary events…
        </p>
      </div>
    );
  }

  /* ── Page ── */
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      <PublicTopNavbar />

      <main className="flex-1 pb-24">

        {/* HERO */}
        <section
          className="py-20 px-8 text-center"
          style={{
            background: "linear-gradient(180deg, #f8fafc 0%, var(--bg) 100%)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <div className="max-w-2xl mx-auto">
            {/* Badge — same pill style as sidebar category/status badges */}
            <span
              className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase mb-4 px-3 py-1.5 rounded-full"
              style={{
                color: "var(--accent)",
                background: "var(--accent-bg)",
                border: "1px solid var(--accent-border)",
              }}
            >
              <span className="material-symbols-outlined text-[12px]">auto_awesome</span>
              Discover &amp; Explore
            </span>

            <h2
              className="text-4xl md:text-5xl font-extrabold leading-tight mb-4"
              style={{ color: "var(--text-h)", letterSpacing: "-1.5px" }}
            >
              Experience the Extraordinary Events Around You
            </h2>

            <p className="text-base md:text-lg leading-relaxed mb-8" style={{ color: "var(--text)" }}>
              Temukan berbagai event menarik dari konser musik, konferensi teknologi, hingga pameran seni budaya terbaik.
            </p>

            <a
              href="#upcoming-events"
              className="inline-flex items-center gap-2 text-sm font-bold px-6 py-3.5 rounded-xl transition-opacity hover:opacity-90 active:scale-95"
              style={{
                background: "var(--text-h)",
                color: "#fff",
                boxShadow: "0 4px 16px rgba(15,23,42,0.18)",
                textDecoration: "none",
              }}
            >
              <span className="material-symbols-outlined text-base">expand_more</span>
              Explore Events Now
            </a>
          </div>
        </section>

        {/* EVENTS CONTAINER */}
        <div id="upcoming-events" className="max-w-7xl mx-auto px-5 lg:px-8 mt-12">

          {/* Section header + filters */}
          <div className="mb-8">
            <h3 className="text-xl font-bold" style={{ color: "var(--text-h)" }}>
              Available Events
            </h3>
            <p className="text-sm mt-1 mb-5" style={{ color: "var(--text)", opacity: 0.7 }}>
              Jelajahi daftar event terdekat dan amankan tiket Anda sebelum kehabisan.
            </p>

            {/* Filter row — same input style as Dashboard inputs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Search */}
              <input
                type="text"
                placeholder="Search events..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="text-sm px-4 py-3 rounded-xl outline-none transition-all duration-150"
                style={{
                  border: "1px solid var(--border)",
                  background: "var(--bg)",
                  color: "var(--text-h)",
                }}
                onFocus={e => {
                  e.currentTarget.style.borderColor = "var(--accent)";
                  e.currentTarget.style.boxShadow = "0 0 0 3px var(--accent-bg)";
                }}
                onBlur={e => {
                  e.currentTarget.style.borderColor = "var(--border)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              />

              {/* Category */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-sm px-4 py-3 rounded-xl outline-none"
                style={{ border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-h)" }}
              >
                <option value="">All Categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>

              {/* Location */}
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

          {/* Grid or empty state */}
          {filteredEvents.length === 0 ? (
            <div className="space-y-8">
              {/* Empty */}
              <div
                className="text-center py-14 rounded-2xl"
                style={{ background: "#f8fafc", border: "1.5px dashed var(--border)" }}
              >
                <span
                  className="material-symbols-outlined text-5xl block mb-3"
                  style={{ color: "var(--text)", opacity: 0.25 }}
                >
                  search_off
                </span>
                <h4 className="text-base font-bold mb-1.5" style={{ color: "var(--text-h)" }}>
                  Event tidak ditemukan
                </h4>
                <p className="text-sm" style={{ color: "var(--text)" }}>
                  Tidak ada event yang sesuai dengan pencarianmu.
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text)", opacity: 0.6 }}>
                  Coba gunakan kata kunci lain atau lihat rekomendasi di bawah.
                </p>
              </div>

              {/* Suggested */}
              {suggestedEvents.length > 0 && (
                <>
                  <h4 className="text-base font-bold" style={{ color: "var(--text-h)" }}>
                    Recommended Events
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {suggestedEvents.map((e) => <EventCard key={e.id} event={e} />)}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((e) => <EventCard key={e.id} event={e} />)}
            </div>
          )}
        </div>

      <ReviewSection reviews={reviews} />
      </main>

      {/* FOOTER — same dark background as dashboard */}
      <footer
        className="w-full text-center text-sm py-8"
        style={{
          background: "var(--text-h)",
          color: "rgba(255,255,255,0.4)",
          borderTop: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        © 2026 EventHub. All rights reserved.
      </footer>
    </div>
  );
}

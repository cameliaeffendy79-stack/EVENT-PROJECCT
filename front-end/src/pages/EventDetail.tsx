import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../lib/api";

/* ===================== TYPES ===================== */
interface Ticket {
  id: number;
  name: string;
  price: number;
  quota: number;
  sold?: number;
  voucher?: number ;
}

interface Event {
  id: number;
  title: string;
  description?: string;
  location?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  venue_name?: string;
  venue_address?: string;
  latitude?: number | null;
  longitude?: number | null;
  images?: string[];
  tickets?: Ticket[];
}

export default function EventDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [event,   setEvent]   = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvent = async (): Promise<void> => {
      try {
        const response = await api.get(`/events/${id}`);
        setEvent(response.data.data);
      } catch (error) {
        console.error(error);
        alert("Failed to fetch event detail");
      } finally {
        setLoading(false);
      }
    };
    void fetchEvent();
  }, [id]);

  const handleBookTicket = (ticket: Ticket): void => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    const remaining = ticket.quota - (ticket.sold ?? 0);
    if (remaining <= 0) {
      alert("Maaf, tiket ini sudah habis.");
      return;
    }

 
    navigate("/transaction/new", {
      state: {
        eventId:  event?.id,
        ticketId: ticket.id,
        ticket,
        event: {
          id:         event?.id,
          title:      event?.title,
          location:   event?.location,
          venue_name: event?.venue_name,
          start_date: event?.start_date,
        },
      },
    });
  };

    if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border)", borderTopColor: "var(--accent)" }}
          />
          <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>Loading event…</p>
        </div>
      </div>
    );
  }
  if (!event) {
    return <div className="p-10 text-center" style={{ color: "var(--text)" }}>Event not found</div>;
  }

  return (
    <div className="min-h-screen pb-20" style={{ background: "var(--bg)" }}>
      {/* Hero Image */}
      <div className="relative h-[350px] w-full overflow-hidden">
        <img
          src={event.images?.[0] ?? "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4"}
          alt={event.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-6 w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20 transition-all"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-5 lg:px-8 -mt-20 relative z-10">
        <div className="p-8 rounded-3xl border shadow-xl" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>

          <span
            className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-4"
            style={{ background: "var(--accent-bg)", color: "var(--accent)", border: "1px solid var(--accent-border)" }}
          >
            {event.category}
          </span>

          <h1 className="text-4xl font-bold mb-4" style={{ color: "var(--text-h)" }}>{event.title}</h1>

          <p className="text-lg mb-8" style={{ color: "var(--text)", opacity: 0.8 }}>
            {event.description}
          </p>

          {/* Info */}
          <div className="space-y-4 mb-10 text-sm" style={{ color: "var(--text)" }}>
            {[
              { icon: "location_on",  text: event.location },
              { icon: "business",     text: event.venue_name    ?? "-" },
              { icon: "home_pin",     text: event.venue_address ?? "-" },
              {
                icon: "schedule",
                text: event.start_date
                  ? `${new Date(event.start_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}${
                      event.end_date
                        ? ` - ${new Date(event.end_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`
                        : ""
                    }`
                  : "-",
              },
            ].map(({ icon, text }) => (
              <div key={icon} className="flex items-center gap-3">
                <span className="material-symbols-outlined" style={{ color: "var(--accent)" }}>{icon}</span>
                <span>{text}</span>
              </div>
            ))}
          </div>

          {/* Map */}
          <div className="mt-10 mb-10">
            <h2 className="text-2xl font-bold mb-4">Location Map</h2>
            <iframe
              title="Event Location"
              width="100%"
              height="400"
              loading="lazy"
              className="rounded-2xl border"
              src={
                event.latitude && event.longitude
                  ? `https://maps.google.com/maps?q=${event.latitude},${event.longitude}&z=15&output=embed`
                  : `https://maps.google.com/maps?q=${encodeURIComponent(event.location ?? event.venue_address ?? "")}&z=15&output=embed`
              }
            />
            <a
              href={
                event.latitude && event.longitude
                  ? `https://www.google.com/maps?q=${event.latitude},${event.longitude}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location ?? event.venue_address ?? "")}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-4 px-5 py-3 rounded-xl font-bold text-white"
              style={{ background: "var(--accent)" }}
            >
              <span className="material-symbols-outlined">map</span>
              Open in Google Maps
            </a>
          </div>

          {/* Tickets */}
          <div>
            <h2 className="text-2xl font-bold mb-6" style={{ color: "var(--text-h)" }}>Tickets</h2>
            <div className="space-y-4">
              {event.tickets?.map((ticket) => {
                const remaining = ticket.quota - (ticket.sold ?? 0);
                const isSoldOut = remaining <= 0;

                return (
                  <div
                    key={ticket.id}
                    className="border rounded-2xl p-5 flex justify-between items-center"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <div>
                      <h3 className="font-bold text-lg" style={{ color: "var(--text-h)" }}>{ticket.name}</h3>
                      <p className="text-sm" style={{ color: "var(--text)", opacity: 0.7 }}>
                        {isSoldOut ? "Tiket habis" : `Sisa: ${remaining} tiket`}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-lg" style={{ color: "var(--accent)" }}>
                        {ticket.price === 0 ? "FREE" : `Rp ${ticket.price.toLocaleString("id-ID")}`}
                      </p>
                      <button
                        onClick={() => handleBookTicket(ticket)}
                        disabled={isSoldOut}
                        className={`mt-3 px-5 py-2 rounded-xl font-bold transition-all ${
                          isSoldOut ? "cursor-not-allowed" : "hover:opacity-90 active:scale-95"
                        }`}
                        style={{ background: isSoldOut ? "var(--border)" : "var(--accent)", color: "#fff" }}
                      >
                        {isSoldOut ? "Sold Out" : "Book Ticket"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
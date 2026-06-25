import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

/* ===================== SIDEBAR ===================== */
function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const navItems = [
    { label: "Dashboard", icon: "dashboard", path: "/dashboard-organizer" },
    { label: "My Events", icon: "event", path: "/my-events" },
    { label: "Transactions", icon: "receipt_long", path: "/organizer/transactions" },
    { label: "Analytics", icon: "bar_chart", path: "/organizer/analytics" },
    { label: "Attendees", icon: "group", path: "/organizer/attendees" },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-20 lg:hidden"
          style={{ background: "rgba(0,0,0,0.3)", backdropFilter: "blur(2px)" }}
          onClick={onClose}
        />
      )}
      <aside
        style={{
          background: "var(--bg, #fff)",
          borderRight: "1px solid var(--border, #e2e8f0)",
          transition: "transform 0.3s cubic-bezier(.4,0,.2,1)",
        }}
        className={`
          fixed left-0 top-0 h-screen w-64 flex flex-col px-5 py-7 z-30
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 mb-10">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--accent-bg, #f1f5f9)", border: "1px solid var(--accent-border, #cbd5e1)" }}
          >
            <span className="material-symbols-outlined" style={{ color: "var(--accent, #3b82f6)", fontSize: 20 }}>
              calendar_month
            </span>
          </div>
          <div>
            <p className="font-semibold text-base leading-tight" style={{ color: "var(--text-h, #0f172a)" }}>
              Karcis<span style={{ color: "var(--accent, #3b82f6)" }}>.com</span>
            </p>
            <p className="text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
              Organizer Portal
            </p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = window.location.pathname === item.path || (item.path === "/my-events" && window.location.pathname === "/create-event");
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); onClose(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left"
                style={{
                  color: isActive ? "#fff" : "var(--text, #64748b)",
                  background: isActive ? "var(--accent, #3b82f6)" : "transparent"
                }}
                onMouseEnter={e => {
                  if(!isActive) e.currentTarget.style.background = "var(--accent-bg, #f1f5f9)";
                }}
                onMouseLeave={e => {
                  if(!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                <span 
                  className="material-symbols-outlined text-[18px]" 
                  style={{ color: isActive ? "#fff" : "var(--accent, #3b82f6)" }}
                >
                  {item.icon}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => { navigate("/create-event"); onClose(); }}
          className="w-full py-3 rounded-xl text-sm font-semibold mb-2 transition-opacity hover:opacity-90 opacity-40 cursor-not-allowed"
          disabled
          style={{ background: "var(--accent, #3b82f6)", color: "#fff" }}
        >
          + Create Event
        </button>
        <button
          onClick={logout}
          className="w-full py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-red-50"
          style={{ border: "1px solid var(--border, #e2e8f0)", color: "#dc2626", background: "transparent" }}
        >
          Log out
        </button>
      </aside>
    </>
  );
}

/* ===================== FORM FIELD ===================== */
function Field({
  label, icon, children,
}: {
  label: string; icon: string; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text, #64748b)" }}>
        <span className="material-symbols-outlined text-[16px]" style={{ color: "var(--accent, #3b82f6)" }}>{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass = "w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 transition bg-white";

/* ===================== MAIN PAGE ===================== */
export default function CreateEvent() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  

  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    category: "",
    start_date: "",
    end_date: "",
    price: "",
    capacity: "",
    image: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImagePreview(result);
      setForm({ ...form, image: result });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!form.title || !form.start_date || !form.location) {
      return alert("Title, start date, and location are required");
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const formattedStartDate = new Date(form.start_date).toISOString();
      const formattedEndDate = new Date(form.end_date).toISOString();
      await api.post(
        "/events",
        {
          title: form.title,
          description: form.description,
          category: form.category,
          location: form.location,
          start_date: formattedStartDate,
          end_date: formattedEndDate,
          venue_name: form.location,
          venue_address: form.location,
          latitude: null,
          longitude: null,
          tickets: [
            {
              name: "Regular Ticket",
              price: Number(form.price) || 0,
              quota: Number(form.capacity) || 100,
            },
          ],
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      alert("Event created successfully!");
      navigate("/my-events");
    } catch (error: any) {
      alert(error.response?.data?.message || "Failed to create event");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--bg, #fff)" }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64">
        {/* HEADER */}
        <header
          className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 lg:px-8"
          style={{ background: "var(--bg, #fff)", borderBottom: "1px solid var(--border, #e2e8f0)" }}
        >
          <button
            className="lg:hidden p-2 rounded-xl"
            style={{ border: "1px solid var(--border, #e2e8f0)" }}
            onClick={() => setSidebarOpen(true)}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ color: "var(--text, #64748b)" }}>menu</span>
          </button>

          <div className="hidden lg:block">
            <h2 className="text-lg font-semibold leading-tight" style={{ color: "var(--text-h, #0f172a)" }}>Create Event</h2>
            <p className="text-sm" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>
              Fill in the details below to publish your event
            </p>
          </div>

          <p className="lg:hidden text-base font-semibold" style={{ color: "var(--text-h, #0f172a)" }}>Create Event</p>

          <button
            onClick={() => navigate("/my-events")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition"
            style={{ borderColor: "var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)", background: "#fff" }}
            onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"}
            onMouseLeave={e => e.currentTarget.style.background = "#fff"}
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Back
          </button>
        </header>

        {/* BODY CONTENT */}
        <main className="px-5 py-6 lg:px-8 lg:py-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* LEFT — MAIN FORM */}
            <div className="lg:col-span-2 space-y-5">
              
              {/* Basic Info */}
              <div className="rounded-2xl p-6 border" style={{ background: "#fff", borderColor: "var(--border, #e2e8f0)" }}>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-blue-50 text-blue-600">
                    <span className="material-symbols-outlined text-[18px]">info</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm" style={{ color: "var(--text-h, #0f172a)" }}>Basic Information</h3>
                    <p className="text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.7 }}>Title, description, and category</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <Field label="Event Title" icon="title">
                    <input
                      name="title"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="e.g. Summer Music Festival"
                      className={inputClass}
                      style={{ borderColor: "var(--border, #e2e8f0)" }}
                    />
                  </Field>

                  <Field label="Description" icon="description">
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Describe your event..."
                      rows={4}
                      className={`${inputClass} resize-none`}
                      style={{ borderColor: "var(--border, #e2e8f0)" }}
                    />
                  </Field>

                  <Field label="Category" icon="category">
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      className={inputClass}
                      style={{ borderColor: "var(--border, #e2e8f0)" }}
                    >
                      <option value="">Select category</option>
                      {["Music", "Technology", "Food & Drink", "Sports", "Arts", "Business", "Education", "Other"].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>

              {/* Location & Date */}
              <div className="rounded-2xl p-6 border" style={{ background: "#fff", borderColor: "var(--border, #e2e8f0)" }}>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-50 text-amber-600">
                    <span className="material-symbols-outlined text-[18px]">location_on</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm" style={{ color: "var(--text-h, #0f172a)" }}>Location & Schedule</h3>
                    <p className="text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.7 }}>Where and when your event takes place</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <Field label="Location / Venue Name" icon="place">
                    <input
                      name="location"
                      value={form.location}
                      onChange={handleChange}
                      placeholder="e.g. Jakarta Convention Center, Gelora Bung Karno"
                      className={inputClass}
                      style={{ borderColor: "var(--border, #e2e8f0)" }}
                    />
                  </Field>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Start Date" icon="calendar_today">
                      <input
                        type="datetime-local"
                        name="start_date"
                        value={form.start_date}
                        onChange={handleChange}
                        className={inputClass}
                        style={{ borderColor: "var(--border, #e2e8f0)" }}
                      />
                    </Field>

                    <Field label="End Date" icon="event">
                      <input
                        type="datetime-local"
                        name="end_date"
                        value={form.end_date}
                        onChange={handleChange}
                        className={inputClass}
                        style={{ borderColor: "var(--border, #e2e8f0)" }}
                      />
                    </Field>
                  </div>

                  {/* GOOGLE MAPS INTEGRATION */}
                  <div className="mt-4 pt-2">
                    <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider mb-2" style={{ color: "var(--text, #64748b)" }}>
                      <span className="material-symbols-outlined text-[16px]" style={{ color: "var(--accent, #3b82f6)" }}>map</span>
                      Location Map Preview
                    </label>

                    <div className="rounded-2xl overflow-hidden border" style={{ borderColor: "var(--border, #e2e8f0)" }}>
                      <iframe
                        title="Event Location"
                        width="100%"
                        height="280"
                        loading="lazy"
                        style={{ border: 0 }}
                        src={`https://maps.google.com/maps?q=${encodeURIComponent(
                          form.location || "Jakarta, Indonesia"
                        )}&z=15&output=embed`}
                      />
                    </div>
                    
                    <a
                      href={`https://maps.google.com/maps?q=${encodeURIComponent(form.location || "Jakarta, Indonesia")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 mt-3 px-4 py-2.5 rounded-xl text-xs font-bold transition hover:opacity-90"
                      style={{ background: "var(--accent, #3b82f6)", color: "#fff" }}
                    >
                      <span className="material-symbols-outlined text-[16px]">map</span>
                      Open in Google Maps
                    </a>
                  </div>
                </div>
              </div>

              {/* Tickets & Pricing */}
              <div className="rounded-2xl p-6 border" style={{ background: "#fff", borderColor: "var(--border, #e2e8f0)" }}>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-emerald-50 text-emerald-600">
                    <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm" style={{ color: "var(--text-h, #0f172a)" }}>Tickets & Pricing</h3>
                    <p className="text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.7 }}>Set ticket price and capacity limit</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Ticket Price (Rp)" icon="payments">
                    <input
                      type="number"
                      name="price"
                      value={form.price}
                      onChange={handleChange}
                      placeholder="0 for free tickets"
                      min={0}
                      className={inputClass}
                      style={{ borderColor: "var(--border, #e2e8f0)" }}
                    />
                  </Field>

                  <Field label="Total Capacity" icon="group">
                    <input
                      type="number"
                      name="capacity"
                      value={form.capacity}
                      onChange={handleChange}
                      placeholder="Max slots e.g. 500"
                      min={1}
                      className={inputClass}
                      style={{ borderColor: "var(--border, #e2e8f0)" }}
                    />
                  </Field>
                </div>
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div className="space-y-5">
              
              {/* Image Upload */}
              <div className="rounded-2xl p-6 border" style={{ background: "#fff", borderColor: "var(--border, #e2e8f0)" }}>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-purple-50 text-purple-600">
                    <span className="material-symbols-outlined text-[18px]">image</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm" style={{ color: "var(--text-h, #0f172a)" }}>Event Image</h3>
                    <p className="text-xs" style={{ color: "var(--text, #64748b)", opacity: 0.7 }}>Upload cover design</p>
                  </div>
                </div>

                <label className="block cursor-pointer">
                  <div 
                    className={`w-full rounded-2xl overflow-hidden border-2 border-dashed transition flex flex-col items-center justify-center text-center ${imagePreview ? "p-0 border-solid" : "p-8"}`}
                    style={{ borderColor: "var(--border, #e2e8f0)", background: "#fafafa" }}
                  >
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-44 object-cover"
                      />
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-3xl mb-1.5" style={{ color: "var(--text, #64748b)", opacity: 0.5 }}>
                          cloud_upload
                        </span>
                        <p className="text-xs font-semibold" style={{ color: "var(--text-h, #0f172a)" }}>Click to upload cover</p>
                        <p className="text-[11px] mt-0.5" style={{ color: "var(--text, #64748b)", opacity: 0.6 }}>PNG, JPG up to 5MB</p>
                      </>
                    )}
                  </div>
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                </label>

                {imagePreview && (
                  <button
                    onClick={() => { setImagePreview(null); setForm({ ...form, image: "" }); }}
                    className="w-full mt-3 py-2 rounded-xl border text-xs font-semibold transition"
                    style={{ borderColor: "var(--border, #e2e8f0)", color: "#dc2626" }}
                  >
                    Remove Image
                  </button>
                )}
              </div>

              {/* Summary Preview */}
              <div className="rounded-2xl p-6 border" style={{ background: "#fff", borderColor: "var(--border, #e2e8f0)" }}>
                <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--text-h, #0f172a)" }}>Event Summary</h3>
                <ul className="space-y-3.5">
                  {[
                    { icon: "title", bg: "rgba(59,130,246,0.08)", color: "#2563eb", label: form.title || "No title yet" },
                    { icon: "place", bg: "rgba(245,158,11,0.08)", color: "#d97706", label: form.location || "No location set" },
                    { icon: "calendar_today", bg: "rgba(107,114,128,0.08)", color: "#4b5563", label: form.start_date ? new Date(form.start_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "No schedule set" },
                    { icon: "payments", bg: "rgba(16,185,129,0.08)", color: "#059669", label: form.price ? `Rp ${Number(form.price).toLocaleString("id-ID")}` : "Free Pass" },
                    { icon: "group", bg: "rgba(139,92,246,0.08)", color: "#7c3aed", label: form.capacity ? `${form.capacity} Max Seats` : "Unrestricted slots" },
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: item.bg, color: item.color }}>
                        <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                      </div>
                      <span className="text-xs font-medium truncate flex-1" style={{ color: "var(--text-h, #0f172a)" }}>{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Submit Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
                  style={{ background: "var(--accent, #3b82f6)", color: "#fff" }}
                >
                  <span className="material-symbols-outlined text-base animate-pulse">
                    {loading ? "hourglass_empty" : "rocket_launch"}
                  </span>
                  {loading ? "Publishing Event..." : "Publish Event"}
                </button>

                <button
                  onClick={() => navigate("/my-events")}
                  className="w-full py-3 rounded-xl border text-sm font-semibold transition bg-white"
                  style={{ borderColor: "var(--border, #e2e8f0)", color: "var(--text, #64748b)" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#fff1f1"}
                  onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                >
                  Cancel
                </button>
              </div>

            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
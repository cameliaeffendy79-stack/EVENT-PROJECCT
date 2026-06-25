import { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

interface EventData {
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  location: string;
  category: string;
  venue_name: string;
  image?: string;
  image_url?: string;
  images?: string[]; 
}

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

        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => {
            const isActive = window.location.pathname === item.path || (item.path === "/my-events" && window.location.pathname.startsWith("/edit-event"));
            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left"
                style={{
                  color: isActive ? "#fff" : "var(--text, #64748b)",
                  background: isActive ? "var(--accent, #3b82f6)" : "transparent"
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
          onClick={() => {
            navigate("/create-event");
            onClose();
          }}
          className="w-full py-3 rounded-xl text-sm font-semibold mb-2 transition-opacity hover:opacity-90"
          style={{ background: "var(--accent, #3b82f6)", color: "#fff" }}
        >
          + Create Event
        </button>
        <button
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="w-full py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-red-50"
          style={{ border: "1px solid var(--border, #e2e8f0)", color: "#dc2626", background: "transparent" }}
        >
          Log out
        </button>
      </aside>
    </>
  );
}

/* ===================== MAIN PAGE ===================== */
export default function EditEventOrganizer() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState<EventData>({
    title: "",
    description: "",
    start_date: "",
    end_date: "",
    location: "",
    category: "",
    venue_name: "",
  });

  // State untuk manajemen maksimal 3 gambar
  const [imagesList, setImagesList] = useState<Array<string | File>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchEventDetail();
  }, [id]);

  const fetchEventDetail = async () => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const response = await api.get(`/events/${id}`, { headers });
      const event = response.data.data;

      const formatForInput = (isoString: string) => {
        if (!isoString) return "";
        // Mengambil YYYY-MM-DD saja, mengabaikan 'T' dan sisanya
        return isoString.split("T")[0]; 
      };

      setFormData({
        title: event.title || "",
        description: event.description || "",
        start_date: formatForInput(event.start_date),
        end_date: formatForInput(event.end_date),
        location: event.location || "",
        category: event.category || "",
        venue_name: event.venue_name || "",
      });

      const existingImages: string[] = [];
      if (event.images && Array.isArray(event.images)) {
        existingImages.push(...event.images);
      } else if (event.image_url) {
        existingImages.push(event.image_url);
      } else if (event.image) {
        existingImages.push(event.image);
      }

      setImagesList(existingImages.slice(0, 3));
    } catch (error) {
      console.error("Failed to fetch event detail:", error);
      alert("Failed to load event data");
      navigate("/my-events");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);

    setImagesList((prev) => {
      const totalImages = [...prev, ...selectedFiles];
      if (totalImages.length > 3) {
        alert("You can only upload a maximum of 3 images.");
        return totalImages.slice(0, 3);
      }
      return totalImages;
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImagesList((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (new Date(formData.end_date) < new Date(formData.start_date)) {
    return alert("End date cannot be earlier than start date");
  }

  setSubmitting(true);
    setSubmitting(true);

    const token = localStorage.getItem("token");
    const headers = { 
      Authorization: `Bearer ${token}`,
      "Content-Type": "multipart/form-data"
    };
    if (isNaN(new Date(formData.start_date).getTime())) {
      return alert("Invalid start date");
    }

    try {
      const dataToSend = new FormData();
      dataToSend.append("title", formData.title);
      dataToSend.append("description", formData.description);
      dataToSend.append("start_date", new Date(formData.start_date).toISOString());
      dataToSend.append("end_date", new Date(formData.end_date).toISOString());
      dataToSend.append("location", formData.location);
      dataToSend.append("category", formData.category);
      dataToSend.append("venue_name", formData.venue_name);

      imagesList.forEach((img) => {
        if (img instanceof File) {
          dataToSend.append("images", img);
        } else {
          dataToSend.append("existing_images", img);
        }
      });

      await api.put(`/events/${id}`, dataToSend, { headers });
      alert("Event updated successfully!");
      navigate("/my-events");
    } catch (error: any) {
      console.error("Failed to update event:", error);
      alert(error.response?.data?.message || "Failed to update event");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg, #fff)" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: "#cbd5e1", borderTopColor: "#3b82f6" }} />
          <p className="text-sm text-slate-500">Loading event details…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64">
        {/* TOP NAVBAR */}
        <header className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 lg:px-8 bg-white border-b border-slate-200">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-xl border border-slate-200"
              onClick={() => setSidebarOpen(true)}
            >
              <span className="material-symbols-outlined text-[20px] text-slate-500">menu</span>
            </button>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 leading-tight">Edit Event</h2>
              <p className="hidden lg:block text-sm text-slate-500">Modify your event descriptions, timing, location, or images</p>
            </div>
          </div>
          
          <button
            type="button"
            onClick={() => navigate("/my-events")}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
          >
            Back
          </button>
        </header>

        {/* BODY CONTENT */}
        <main className="px-5 py-6 lg:px-8 lg:py-8 max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-sm space-y-6">
            
            {/* COMPONENT UPLOAD IMAGE */}
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-3">Event Images (Max 3)</label>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {imagesList.map((img, index) => {
                  const imagePreviewUrl = img instanceof File ? URL.createObjectURL(img) : img;

                  return (
                    <div key={index} className="relative group aspect-video sm:h-36 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                      <img src={imagePreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index)}
                          className="bg-red-600 text-white px-3 py-1.5 rounded-lg shadow hover:scale-105 active:scale-95 duration-150 flex items-center gap-1 text-xs font-semibold"
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                          Remove
                        </button>
                      </div>
                      <span className="absolute bottom-2 left-2 bg-slate-900/70 backdrop-blur-sm text-white px-2 py-0.5 rounded-md text-[10px] font-medium tracking-wide">
                        Slot {index + 1}
                      </span>
                    </div>
                  );
                })}

                {/* Slot Kosong untuk Upload */}
                {imagesList.length < 3 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-video sm:h-36 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:bg-slate-50 hover:border-blue-500 hover:text-blue-500 transition duration-200 gap-1.5"
                  >
                    <span className="material-symbols-outlined text-2xl">add_a_photo</span>
                    <span className="text-xs font-semibold">Upload Photo ({imagesList.length}/3)</span>
                  </button>
                )}
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                multiple
                className="hidden"
              />
              <p className="text-xs text-slate-400 mt-2.5">Supports JPG, PNG, or WEBP formats. Max 3 files.</p>
            </div>

            <hr className="border-slate-100" />

            {/* EVENT TITLE */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Event Title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition text-sm text-slate-800 placeholder-slate-400"
                placeholder="e.g. Grand Music Concert 2026"
              />
            </div>

            {/* DESCRIPTION */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                required
                rows={4}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition text-sm text-slate-800 placeholder-slate-400 resize-none"
                placeholder="Write clear details about your event..."
              />
            </div>

            {/* ROW 2: DATES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Start Date</label>
                <input
                  type="date"
                  name="start_date"
                  value={formData.start_date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition text-sm text-slate-800"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">End Date</label>
                <input
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition text-sm text-slate-800"
                />
              </div>
            </div>

            {/* ROW 3: VENUE & CATEGORY */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Venue Name</label>
                <input
                  type="text"
                  name="venue_name"
                  value={formData.venue_name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition text-sm text-slate-800 placeholder-slate-400"
                  placeholder="e.g. Jakarta Convention Center"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 
                  focus:bg-white focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition text-sm text-slate-800"
                >
                  <option value="">Select Category</option>
                  <option value="Music">Music</option>
                  <option value="Conference">Technology</option>
                  <option value="Sports">Sports</option>
                  <option value="Exhibition">Arts</option>
                  <option value="Workshop">Business</option>
                  <option value="Workshop">Food & Drink</option>
                  <option value="Workshop">Education</option>
                  <option value="Workshop">Other</option>
                </select>
              </div>
            </div>

            {/* LOCATION / CITY */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Location (City)</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition text-sm text-slate-800 placeholder-slate-400"
                placeholder="e.g. Jakarta, Indonesia"
              />
            </div>

            {/* FOOTER ACTIONS */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => navigate("/my-events")}
                className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-50 text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:opacity-90 transition flex items-center gap-2 disabled:opacity-50 shadow-sm"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">save</span>
                    Save Changes
                  </>
                )}
              </button>
            </div>

          </form>
        </main>
      </div>
    </div>
  );
}
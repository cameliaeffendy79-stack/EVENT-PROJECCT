import React, { useEffect, useState } from "react";
import api from "../lib/api";

interface CreateVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface EventOption {
  id: number;
  title: string;
}

export default function CreateVoucherModal({ isOpen, onClose }: CreateVoucherModalProps) {
  /* State Opsi Pilihan Event */
  const [voucherCode, setVoucherCode] = useState("");
  const [events, setEvents] = useState<EventOption[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");

  /* State Input Form Voucher */
  const [discountAmount, setDiscountAmount] = useState("");
  const [quota, setQuota] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  /* State Status UI */
  const [loading, setLoading] = useState(false);
  const [fetchingEvents, setFetchingEvents] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  /* Ambil daftar event milik organizer ketika modal dibuka */
  useEffect(() => {
    if (isOpen) {
      const fetchOrganizerEvents = async () => {
        setFetchingEvents(true);
        setError(null);
        
        // Mengambil token yang sama seperti di komponen utama Anda
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };

        try {
          // ✅ DI-FIX: Endpoint disesuaikan ke "/events" lengkap dengan header token sesuai backend Anda
          const res = await api.get("/events", { headers });
          setEvents(res.data.data ?? []);
        } catch (err: any) {
          console.error("Failed to load organizer events:", err);
          setError("Failed to load event list. Please check your login status.");
        } finally {
          setFetchingEvents(false);
        }
      };

      fetchOrganizerEvents();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validasi Sederhana Kriteria Bisnis
    if (!voucherCode.trim()) return setError("Voucher code is required");
    if (!selectedEventId) return setError("Please select a target event");
    if (Number(discountAmount) <= 0) return setError("Discount amount must be greater than 0");
    if (Number(quota) <= 0) return setError("Quota must be greater than 0");
    if (new Date(startDate) >= new Date(endDate)) return setError("End date must be after start date");

    setLoading(true);
    
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // Mengirimkan data ke endpoint voucher dengan selectedEventId hasil pilihan user
      await api.post(`/vouchers/events/${selectedEventId}/vouchers`, {
          code: voucherCode,
          event_id: Number(selectedEventId),
          discount_amount: Number(discountAmount),
          quota: Number(quota),
          start_date: startDate,
          end_date: endDate,
        },
        { headers } // Menyertakan header token jika endpoint POST voucher memutuhkan otentikasi
      );

      setSuccess(true);
      
      // Reset Form Inputs setelah berhasil publikasi promo
      setDiscountAmount("");
      setQuota("");
      setStartDate("");
      setEndDate("");
      setSelectedEventId("");
      
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to create voucher");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div 
        className="w-full max-w-md rounded-2xl p-6 flex flex-col gap-4 shadow-xl border animate-fade-in"
        style={{ background: "var(--bg, #fff)", borderColor: "var(--border, #e2e8f0)" }}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold" style={{ color: "var(--text-h, #0f172a)" }}>Create Event Voucher</h3>
          <button 
            onClick={onClose} 
            className="p-1 rounded-lg hover:bg-[var(--accent-bg, #f1f5f9)] transition-colors"
            style={{ color: "var(--text, #64748b)", opacity: 0.6 }}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {error && <p className="text-xs font-medium p-3 rounded-xl bg-red-500/10 text-red-500">{error}</p>}
        {success && <p className="text-xs font-medium p-3 rounded-xl bg-green-500/10 text-green-500">Voucher promotion created successfully!</p>}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          
          {/* SELECT TARGET EVENT DROPDOWN */}
          <div className="flex flex-col gap-1.5">
            <label className="font-medium" style={{ color: "var(--text, #64748b)", opacity: 0.8 }}>Choose Event</label>
            <input
              type="text"
              placeholder="Ex: DISKONASIK"
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value.toUpperCase())} 
              required
              className="w-full px-3 py-2.5 rounded-xl bg-transparent outline-none"
              style={{ border: "1px solid var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)" }}
            />
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              required
              disabled={fetchingEvents}
              className="w-full px-3 py-2.5 rounded-xl transition-all outline-none bg-transparent"
              style={{ border: "1px solid var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)" }}
            >
              <option value="" disabled style={{ background: "var(--bg, #fff)" }}>
                {fetchingEvents ? "Loading events..." : "-- Select an Event --"}
              </option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id} style={{ background: "var(--bg, #fff)", color: "var(--text-h, #0f172a)" }}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="font-medium" style={{ color: "var(--text, #64748b)", opacity: 0.8 }}>Discount (Rp)</label>
              <input
                type="number"
                placeholder="Ex: 25000"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl bg-transparent outline-none"
                style={{ border: "1px solid var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)" }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-medium" style={{ color: "var(--text, #64748b)", opacity: 0.8 }}>Quota</label>
              <input
                type="number"
                placeholder="Ex: 50"
                value={quota}
                onChange={(e) => setQuota(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl bg-transparent outline-none"
                style={{ border: "1px solid var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)" }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-medium" style={{ color: "var(--text, #64748b)", opacity: 0.8 }}>Start Date</label>
            <input
              type="datetime-local"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-xl bg-transparent outline-none"
              style={{ border: "1px solid var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)" }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-medium" style={{ color: "var(--text, #64748b)", opacity: 0.8 }}>End Date (Expiry)</label>
            <input
              type="datetime-local"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-xl bg-transparent outline-none"
              style={{ border: "1px solid var(--border, #e2e8f0)", color: "var(--text-h, #0f172a)" }}
            />
          </div>

          <button
            type="submit"
            disabled={loading || success || fetchingEvents}
            className="w-full py-3 rounded-xl font-semibold text-white transition-opacity mt-2"
            style={{ background: "var(--accent, #3b82f6)", opacity: loading ? 0.6 : 1 }}
          >
            {loading ? "Publishing..." : "Publish Voucher"}
          </button>
        </form>
      </div>
    </div>
  );
}



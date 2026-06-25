import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import api from "../lib/api";

/* ===================== HELPERS ===================== */
function getErrorMessage(err: unknown, fallback: string): string {
  if (err !== null && typeof err === "object" && "response" in err) {
    const msg = (err as { response?: { data?: { message?: unknown } } }).response?.data?.message;
    if (typeof msg === "string") return msg;
  }
  return fallback;
}

const fmt = (n: number): string => `Rp ${n.toLocaleString("id-ID")}`;

function useCountdown(expiredAt: string | null): string {
  const [timeLeft, setTimeLeft] = useState("");
  useEffect(() => {
    if (!expiredAt) return;
    const tick = (): void => {
      const diff = new Date(expiredAt).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Kedaluwarsa"); return; }
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1_000);
      setTimeLeft(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    tick();
    const intervalId = setInterval(tick, 1_000);
    return () => clearInterval(intervalId);
  }, [expiredAt]);
  return timeLeft;
}

/* ===================== TYPES ===================== */
interface Coupon {
  id: number;
  discount_amount: number;
  expired_at: string | null;
  is_used: boolean;
}

interface Voucher {
  id: number;
  discount_amount: number;
  start_date: string | null;
  end_date: string | null;
  quota: number;
  used_count: number;
}

interface TicketInfo {
  id: number;
  name: string;
  price: number;
}

interface EventInfo {
  id: number;
  title: string;
  location?: string;
  venue_name?: string;
  start_date?: string;
}

// State yang dikirim dari EventDetail via navigate()
interface BookingState {
  eventId: number;
  ticketId: number;
  ticket: TicketInfo;
  event: EventInfo;
}

interface TransactionItem {
  id: number;
  quantity: number;
  price: number;
  subtotal: number;
  tickets?: { name: string; price: number };
}

type TxStatus =
  | "WAITING_FOR_PAYMENT"
  | "WAITING_FOR_ADMIN_CONFIRMATION"
  | "DONE"
  | "REJECTED"
  | "CANCELED"
  | "EXPIRED";

interface Transaction {
  id: number;
  status: TxStatus;
  original_price: number;
  discount_amount: number;
  final_price: number;
  points_used: number;
  payment_proof: string | null;
  created_at: string;
  expired_at: string | null;
  coupon_id: number | null;
  voucher_id: number | null;
  event_id: number;
  events?: EventInfo;
  transaction_items?: TransactionItem[];
  coupons?: Coupon | null;
  vouchers?: Voucher | null;
}

/* ===================== CONSTANTS ===================== */
const STATUS_LABEL: Record<TxStatus, string> = {
  WAITING_FOR_PAYMENT:            "Menunggu Pembayaran",
  WAITING_FOR_ADMIN_CONFIRMATION: "Menunggu Konfirmasi",
  DONE:    "Selesai",
  REJECTED: "Ditolak",
  CANCELED: "Dibatalkan",
  EXPIRED:  "Kedaluwarsa",
};
const STATUS_COLOR: Record<TxStatus, string> = {
  WAITING_FOR_PAYMENT:            "bg-yellow-100 text-yellow-700",
  WAITING_FOR_ADMIN_CONFIRMATION: "bg-blue-100 text-blue-700",
  DONE:     "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELED: "bg-slate-100 text-slate-500",
  EXPIRED:  "bg-orange-100 text-orange-600",
};

/* ===================== COMPONENT ===================== */
export default function TransactionPage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  // Jika id === "new", kita dalam mode booking baru dari EventDetail
  const isNewBooking = id === "new";
  const bookingState = isNewBooking
    ? (location.state as BookingState | null)
    : null;

  /* ── State: mode booking baru ─────────────────── */
  const [quantity,          setQuantity]          = useState(1);
  const [selectedCouponId,  setSelectedCouponId]  = useState<number | null>(null);
  const [selectedVoucherId, setSelectedVoucherId] = useState<number | null>(null);
  const [usePoints,         setUsePoints]         = useState(false);
  const [coupons,           setCoupons]           = useState<Coupon[]>([]);
  const [vouchers,          setVouchers]          = useState<Voucher[]>([]);
  const [pointsBalance,     setPointsBalance]     = useState(0);
  const [creating,          setCreating]          = useState(false);

  // State untuk voucher manual input
  const [voucherCode, setVoucherCode] = useState("");
  const [validating, setValidating] = useState(false);

  /* ── State: transaksi yang sudah ada ──────────── */
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl,   setPreviewUrl]   = useState<string | null>(null);

  /* ── Shared ───────────────────────────────────── */
  const [loading,    setLoading]    = useState(!isNewBooking);
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  const timeLeft = useCountdown(transaction?.expired_at ?? null);

  const handleValidateVoucher = async () => {
  if (!voucherCode.trim() || !bookingState) return;
  setValidating(true);
  try {
    const res = await api.post("/vouchers/validate", { 
      code: voucherCode,
      eventId: bookingState.eventId // UBAH MENJADI "eventId"
    });
    const validVoucher = res.data.data;
    // Menambahkan voucher hasil validasi ke list agar bisa dipilih
    setVouchers((prev) => [...prev, validVoucher]);
    setSelectedVoucherId(validVoucher.id);
    alert("Voucher berhasil diterapkan!");
  } catch (err: any) {
    alert(err.response?.data?.message || "Kode voucher tidak valid");
  } finally {
    setValidating(false);
  }
};

  /* ── Guard: booking baru tapi state kosong ────── */
  useEffect(() => {
    if (isNewBooking && bookingState === null) {
      navigate("/events");
    }
  }, [isNewBooking, bookingState, navigate]);

  /* ── Fetch discount options (mode booking baru) ─ */
  const fetchDiscountOptions = useCallback(async (): Promise<void> => {
    console.log("Booking State:", bookingState);

const couponRes = await api.get("/coupons/my-coupons");
console.log("Coupon Response:", couponRes.data);



const meRes = await api.get("/auth/me");
console.log("Me Response:", meRes.data);
    if (!isNewBooking || bookingState === null) return;
    try {
      // Coupons milik user
      const couponRes = await api.get<{ data: Coupon[] }>("/coupons/my-coupons");
      const rawCoupons: Coupon[] = Array.isArray(couponRes.data.data) ? couponRes.data.data : [];
      setCoupons(
        rawCoupons.filter(
          (c: Coupon) =>
            !c.is_used &&
            (c.expired_at === null || new Date(c.expired_at) > new Date())
        )
      );
    } catch { /* silent */ }

    try {
      // Vouchers untuk event ini — ✅ path yang benar sesuai backend router
      const voucherRes = await api.get<{ data: Voucher[] }>(
         `/vouchers/events/${bookingState.eventId}/vouchers`
      );
      const rawVouchers: Voucher[] = Array.isArray(voucherRes.data.data) ? voucherRes.data.data : [];
      setVouchers(
        rawVouchers.filter(
          (v: Voucher) =>
            (v.used_count ?? 0) < (v.quota ?? 0) &&
            (v.end_date   === null || new Date(v.end_date)   > new Date()) &&
            (v.start_date === null || new Date(v.start_date) <= new Date())
        )
      );
    } catch { /* silent */ }

    try {
      // Points balance user
      const meRes = await api.get<{ data: { points_balance: number } }>("/auth/me");
      setPointsBalance(meRes.data.data?.points_balance ?? 0);
    } catch { /* silent */ }
  }, [isNewBooking, bookingState]);

  /* ── Fetch existing transaction ───────────────── */
  const fetchTransaction = useCallback(async (): Promise<void> => {
    if (isNewBooking || !id) return;
    try {
      setLoading(true);
      const { data } = await api.get<{ data: Transaction }>(`/transactions/${id}`);
      setTransaction(data.data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Gagal memuat transaksi"));
    } finally {
      setLoading(false);
    }
  }, [isNewBooking, id]);

  useEffect(() => { void fetchTransaction(); },      [fetchTransaction]);
  useEffect(() => { void fetchDiscountOptions(); },  [fetchDiscountOptions]);

  /* ── Price preview (mode booking baru) ───────── */
  const pricePreview = useMemo(() => {
    if (!bookingState) return null;
    const original = bookingState.ticket.price * quantity;

    const coupon  = coupons.find((c: Coupon)   => c.id === selectedCouponId)  ?? null;
    const voucher = vouchers.find((v: Voucher) => v.id === selectedVoucherId) ?? null;

    const couponDiscount  = coupon  ? Math.min(coupon.discount_amount  ?? 0, original) : 0;
    const afterCoupon     = original - couponDiscount;
    const voucherDiscount = voucher ? Math.min(voucher.discount_amount ?? 0, afterCoupon) : 0;
    const afterVoucher    = afterCoupon - voucherDiscount;
    const pointsDiscount  = usePoints ? Math.min(pointsBalance, afterVoucher) : 0;

    return {
      original,
      couponDiscount,
      voucherDiscount,
      pointsDiscount,
      total: Math.max(0, afterVoucher - pointsDiscount),
    };
  }, [bookingState, quantity, selectedCouponId, selectedVoucherId, usePoints, pointsBalance, coupons, vouchers]);

  /* ── Create transaction ───────────────────────── */
  const handleCreateTransaction = async (): Promise<void> => {
    if (!bookingState) return;
    try {
      setCreating(true);
      const { data } = await api.post<{ data: Transaction }>("/transactions", {
        event_id:    bookingState.eventId,
        ticket_id:   bookingState.ticketId,
        quantity,
        coupon_id:   selectedCouponId  ?? undefined,
        voucher_id:  selectedVoucherId ?? undefined,
        points_used: usePoints ? pointsBalance : 0,
      });
      // Setelah transaksi dibuat, pindah ke mode upload bukti
      navigate(`/transaction/${data.data.id}`, { replace: true });
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Gagal membuat transaksi"));
    } finally {
      setCreating(false);
    }
  };

  /* ── Upload payment proof ─────────────────────── */
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitPayment = async (): Promise<void> => {
    if (!selectedFile || !transaction) return;
    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append("payment_proof", selectedFile);
      await api.patch(
        `/transactions/${transaction.id}/payment-proof`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      alert("Bukti pembayaran berhasil diunggah!");
      
      // UBAH DARI: navigate("/customer/transactions");
      // MENJADI:
      navigate(`/customer/transaction-detail/${transaction.id}`);
      
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Gagal mengunggah bukti pembayaran"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (): Promise<void> => {
    if (!transaction || !confirm("Batalkan transaksi ini?")) return;
    try {
      setSubmitting(true);
      await api.patch(`/transactions/${transaction.id}/cancel`);
      navigate("/customer/transactions");
    } catch (err: unknown) {
      alert(getErrorMessage(err, "Gagal membatalkan transaksi"));
    } finally {
      setSubmitting(false);
    }
  };

  /* ===================== RENDER ===================== */

  // Loading existing transaction
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Error existing transaction
  if (!isNewBooking && (error !== null || transaction === null)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: "var(--bg)" }}>
        <p className="text-red-500">{error ?? "Transaksi tidak ditemukan"}</p>
        <button onClick={() => navigate("/customer/transactions")} className="text-sm text-blue-600 underline">
          Kembali ke daftar transaksi
        </button>
      </div>
    );
  }

  /* ─── MODE BOOKING BARU ─────────────────────────── */
  if (isNewBooking && bookingState !== null && pricePreview !== null) {
    const { ticket, event } = bookingState;
    const maxQty = 10; // bisa disesuaikan dari ticket.quota - ticket.sold

    

    return (
      <div className="min-h-screen pb-20" style={{ background: "var(--bg)" }}>
        {/* Header */}
        <div className="sticky top-0 z-10 border-b px-5 py-4 flex items-center gap-3"
          style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}>
            <span className="material-symbols-outlined text-[20px]" style={{ color: "var(--text)" }}>arrow_back</span>
          </button>
          <div>
            <h1 className="font-bold text-base" style={{ color: "var(--text-h)" }}>Konfirmasi Pemesanan</h1>
            <p className="text-xs" style={{ color: "var(--text)", opacity: 0.6 }}>{event.title}</p>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-5 py-6 space-y-4">

          {/* Event info */}
          <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <h2 className="font-bold text-lg mb-1" style={{ color: "var(--text-h)" }}>{event.title}</h2>
            {event.venue_name && <p className="text-sm" style={{ color: "var(--text)", opacity: 0.7 }}>{event.venue_name}</p>}
            {event.location   && <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>{event.location}</p>}
            {event.start_date && (
              <p className="text-xs mt-1" style={{ color: "var(--text)", opacity: 0.5 }}>
                {new Date(event.start_date).toLocaleDateString("id-ID", { dateStyle: "full" })}
              </p>
            )}
          </div>

          {/* Ticket + Quantity */}
          <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Tiket</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold" style={{ color: "var(--text-h)" }}>{ticket.name}</p>
                <p className="text-sm" style={{ color: "var(--accent)" }}>
                  {ticket.price === 0 ? "GRATIS" : fmt(ticket.price)} / tiket
                </p>
              </div>
              {/* Quantity selector */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="w-8 h-8 rounded-xl border flex items-center justify-center font-bold disabled:opacity-30"
                  style={{ borderColor: "var(--border)", color: "var(--text-h)" }}
                >−</button>
                <span className="w-6 text-center font-bold" style={{ color: "var(--text-h)" }}>{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={quantity >= maxQty}
                  className="w-8 h-8 rounded-xl border flex items-center justify-center font-bold disabled:opacity-30"
                  style={{ borderColor: "var(--border)", color: "var(--text-h)" }}
                >+</button>
              </div>
            </div>
          </div>

          {/* Points */}
          {pointsBalance > 0 && (
            <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
              <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Poin Saya</p>
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="text-sm font-medium" style={{ color: "var(--text-h)" }}>Gunakan Poin</p>
                  <p className="text-xs" style={{ color: "var(--text)", opacity: 0.6 }}>
                    Saldo: {fmt(pointsBalance)} — hemat {fmt(Math.min(pointsBalance, pricePreview.original - pricePreview.couponDiscount - pricePreview.voucherDiscount))}
                  </p>
                </div>
                <div
                  onClick={() => setUsePoints((v) => !v)}
                  className={`w-11 h-6 rounded-full transition-colors cursor-pointer flex-shrink-0 ${usePoints ? "bg-blue-500" : "bg-slate-200"}`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white shadow mt-0.5 transition-transform ${usePoints ? "translate-x-5.5 ml-0.5" : "ml-0.5"}`} />
                </div>
              </label>
            </div>
          )}

          {/* Coupons */}
          {coupons.length > 0 && (
            <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
              <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Kupon Saya</p>
              <div className="space-y-2">
                {coupons.map((c: Coupon) => (
                  <label
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors"
                    style={{
                      borderColor: selectedCouponId === c.id ? "var(--accent)" : "var(--border)",
                      background:  selectedCouponId === c.id ? "var(--accent-bg)" : "transparent",
                    }}
                  >
                    <div>
                      <p className="text-sm font-medium" style={{ color: "var(--text-h)" }}>
                        Diskon {fmt(c.discount_amount)}
                      </p>
                      {c.expired_at && (
                        <p className="text-xs" style={{ color: "var(--text)", opacity: 0.5 }}>
                          Berlaku s/d {new Date(c.expired_at).toLocaleDateString("id-ID")}
                        </p>
                      )}
                    </div>
                    <input
                      type="radio"
                      name="coupon"
                      checked={selectedCouponId === c.id}
                      onChange={() => setSelectedCouponId(selectedCouponId === c.id ? null : c.id)}
                      onClick={() => { if (selectedCouponId === c.id) setSelectedCouponId(null); }}
                      className="accent-blue-500"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Vouchers Section */}
          <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>
              Pakai Kode Voucher
            </p>
            
            <div className="flex gap-2">
              <input 
                className="flex-1 border rounded-xl px-4 py-3 outline-none transition-colors"
                style={{ 
                  borderColor: "var(--border)", 
                  background: "transparent", 
                  color: "var(--text-h)" 
                }}
                placeholder="Masukkan kode voucher..."
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
              />
              <button 
                onClick={handleValidateVoucher}
                disabled={validating}
                className="px-6 py-3 rounded-xl font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ background: "var(--accent)" }}
              >
                {validating ? "..." : "Terapkan"}
              </button>
            </div>

            {/* Menampilkan voucher yang sudah terpilih setelah divalidasi (mirip dengan selected state di kupon) */}
            {selectedVoucherId && (
              <div className="mt-4 p-3 rounded-xl border flex items-center justify-between" 
                style={{ 
                  borderColor: "var(--accent)", 
                  background: "var(--accent-bg)" 
                }}
              >
                <p className="text-sm font-medium" style={{ color: "var(--text-h)" }}>
                  Voucher: <span className="font-bold">{voucherCode.toUpperCase()}</span> berhasil diterapkan
                </p>
                <button 
                  onClick={() => setSelectedVoucherId(null)}
                  className="text-xs underline"
                  style={{ color: "var(--accent)" }}
                >
                  Hapus
                </button>
              </div>
            )}
          </div>

          {/* Jika tidak ada coupon & voucher sama sekali */}
          {coupons.length === 0 && vouchers.length === 0 && pointsBalance === 0 && (
            <div className="p-4 rounded-2xl border border-dashed text-center" style={{ borderColor: "var(--border)" }}>
              <p className="text-sm" style={{ color: "var(--text)", opacity: 0.5 }}>Tidak ada diskon tersedia</p>
            </div>
          )}

          {/* Ringkasan harga */}
          <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Ringkasan Harga</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between" style={{ color: "var(--text)" }}>
                <span>Harga tiket ({quantity}x)</span>
                <span>{fmt(pricePreview.original)}</span>
              </div>
              {pricePreview.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Diskon kupon</span>
                  <span>- {fmt(pricePreview.couponDiscount)}</span>
                </div>
              )}
              {pricePreview.voucherDiscount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Diskon voucher</span>
                  <span>- {fmt(pricePreview.voucherDiscount)}</span>
                </div>
              )}
              {pricePreview.pointsDiscount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Poin digunakan</span>
                  <span>- {fmt(pricePreview.pointsDiscount)}</span>
                </div>
              )}
              <div className="border-t pt-2 flex justify-between font-bold text-base" style={{ borderColor: "var(--border)", color: "var(--text-h)" }}>
                <span>Total Bayar</span>
                <span style={{ color: "var(--accent)" }}>{fmt(pricePreview.total)}</span>
              </div>
            </div>
          </div>

          {/* Tombol buat transaksi */}
          <button
            onClick={() => { void handleCreateTransaction(); }}
            disabled={creating}
            className="w-full py-4 rounded-2xl font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: "var(--accent)" }}
          >
            {creating ? "Memproses..." : `Pesan Sekarang — ${fmt(pricePreview.total)}`}
          </button>
        </div>
      </div>
    );
  }

  /* ─── MODE EXISTING TRANSACTION ─────────────────── */
  if (transaction === null) return <></>;

  const isWaitingPayment      = transaction.status === "WAITING_FOR_PAYMENT";
  const isWaitingConfirmation = transaction.status === "WAITING_FOR_ADMIN_CONFIRMATION";

  return (
    <div className="min-h-screen pb-20" style={{ background: "var(--bg)" }}>
      {/* Header */}
      <div className="sticky top-0 z-10 border-b px-5 py-4 flex items-center justify-between"
        style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl border" style={{ borderColor: "var(--border)" }}>
          <span className="material-symbols-outlined text-[20px]" style={{ color: "var(--text)" }}>arrow_back</span>
        </button>
        <span className={`text-xs font-semibold px-3 py-1 rounded-full ${STATUS_COLOR[transaction.status]}`}>
          {STATUS_LABEL[transaction.status]}
        </span>
      </div>

      <div className="max-w-2xl mx-auto px-5 py-6 space-y-4">

        {/* Countdown */}
        {(isWaitingPayment || isWaitingConfirmation) && transaction.expired_at !== null && (
          <div className={`p-4 rounded-2xl text-center border ${isWaitingPayment ? "bg-yellow-50 border-yellow-200" : "bg-blue-50 border-blue-200"}`}>
            <p className="text-xs mb-1" style={{ color: "var(--text)", opacity: 0.6 }}>
              {isWaitingPayment ? "Batas waktu pembayaran" : "Menunggu konfirmasi organizer"}
            </p>
            <p className={`text-2xl font-bold font-mono ${isWaitingPayment ? "text-yellow-600" : "text-blue-600"}`}>
              {timeLeft}
            </p>
          </div>
        )}

        {/* Event info */}
        <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <h2 className="font-bold text-lg" style={{ color: "var(--text-h)" }}>
            {transaction.events?.title ?? "—"}
          </h2>
          {transaction.events?.venue_name !== undefined && (
            <p className="text-sm mt-0.5" style={{ color: "var(--text)", opacity: 0.7 }}>{transaction.events.venue_name}</p>
          )}
          {transaction.events?.location !== undefined && (
            <p className="text-sm" style={{ color: "var(--text)", opacity: 0.5 }}>{transaction.events.location}</p>
          )}
        </div>

        {/* Items */}
        <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Tiket</p>
          {(transaction.transaction_items ?? []).map((item: TransactionItem) => (
            <div key={item.id} className="flex justify-between items-center py-2">
              <div>
                <p className="text-sm font-medium" style={{ color: "var(--text-h)" }}>{item.tickets?.name ?? "Tiket"}</p>
                <p className="text-xs" style={{ color: "var(--text)", opacity: 0.5 }}>{item.quantity}x {fmt(item.price)}</p>
              </div>
              <p className="text-sm font-semibold" style={{ color: "var(--text-h)" }}>{fmt(item.subtotal)}</p>
            </div>
          ))}
        </div>

        {/* Diskon yang sudah diterapkan */}
        {(transaction.coupons !== null || transaction.vouchers !== null || (transaction.points_used ?? 0) > 0) && (
          <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Diskon Diterapkan</p>
            {transaction.coupons !== null && transaction.coupons !== undefined && (
              <div className="flex justify-between text-sm py-1">
                <span style={{ color: "var(--text)" }}>Kupon</span>
                <span className="text-emerald-600">- {fmt(transaction.coupons.discount_amount ?? 0)}</span>
              </div>
            )}
            {transaction.vouchers !== null && transaction.vouchers !== undefined && (
              <div className="flex justify-between text-sm py-1">
                <span style={{ color: "var(--text)" }}>Voucher</span>
                <span className="text-emerald-600">- {fmt(transaction.vouchers.discount_amount ?? 0)}</span>
              </div>
            )}
            {(transaction.points_used ?? 0) > 0 && (
              <div className="flex justify-between text-sm py-1">
                <span style={{ color: "var(--text)" }}>Poin</span>
                <span className="text-emerald-600">- {fmt(transaction.points_used)}</span>
              </div>
            )}
          </div>
        )}

        {/* Ringkasan harga */}
        <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Ringkasan Harga</p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between" style={{ color: "var(--text)" }}>
              <span>Harga asli</span>
              <span>{fmt(transaction.original_price)}</span>
            </div>
            {transaction.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Total diskon</span>
                <span>- {fmt(transaction.discount_amount)}</span>
              </div>
            )}
            <div className="border-t pt-2 flex justify-between font-bold text-base" style={{ borderColor: "var(--border)", color: "var(--text-h)" }}>
              <span>Total Bayar</span>
              <span style={{ color: "var(--accent)" }}>{fmt(transaction.final_price)}</span>
            </div>
          </div>
        </div>

        {/* Bukti pembayaran existing */}
        {transaction.payment_proof !== null && transaction.payment_proof !== undefined && (
          <div className="p-5 rounded-2xl border" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text)", opacity: 0.5 }}>Bukti Pembayaran</p>
            <img src={transaction.payment_proof} alt="Bukti pembayaran" className="rounded-xl max-h-64 object-contain border w-full" />
          </div>
        )}

        {/* Upload bukti */}
        {isWaitingPayment && (
          <div className="p-5 rounded-2xl border space-y-3" style={{ background: "var(--bg)", borderColor: "var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text)", opacity: 0.5 }}>Upload Bukti Pembayaran</p>
            <label className="block w-full cursor-pointer">
              <div className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${previewUrl !== null ? "" : "hover:border-blue-400"}`}
                style={{ borderColor: previewUrl !== null ? "var(--accent)" : "var(--border)" }}>
                {previewUrl !== null ? (
                  <img src={previewUrl} alt="Preview" className="mx-auto max-h-48 object-contain rounded" />
                ) : (
                  <>
                    <span className="material-symbols-outlined text-3xl block mb-2" style={{ color: "var(--text)", opacity: 0.3 }}>upload</span>
                    <p className="text-sm" style={{ color: "var(--text)", opacity: 0.5 }}>Klik untuk pilih gambar (JPG/PNG)</p>
                  </>
                )}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>

            <button
              onClick={() => { void handleSubmitPayment(); }}
              disabled={selectedFile === null || submitting}
              className="w-full py-3 rounded-xl font-bold text-white disabled:opacity-50 transition-opacity hover:opacity-90"
              style={{ background: "var(--accent)" }}
            >
              {submitting ? "Mengunggah..." : "Konfirmasi Pembayaran"}
            </button>

            <button
              onClick={() => { void handleCancel(); }}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl text-sm font-medium border transition-colors"
              style={{ borderColor: "rgba(239,68,68,0.3)", color: "rgb(239,68,68)" }}
            >
              Batalkan Transaksi
            </button>
          </div>
        )}

        <p className="text-center text-xs" style={{ color: "var(--text)", opacity: 0.4 }}>
          ID #{transaction.id} · {new Date(transaction.created_at).toLocaleString("id-ID")}
        </p>
      </div>
    </div>
  );
}
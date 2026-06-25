import React, { useEffect, useState } from "react";
import api from "../../lib/api";
import StarRating from "./StarRating";


// ReviewModal.tsx
export default function ReviewModal({ 
  eventId, eventTitle, onClose, onSuccess, existingReview 
}: { 
  eventId: number; 
  eventTitle: string; 
  onClose: () => void; 
  onSuccess: () => void;
  existingReview?: { id: number; rating: number; comment: string };
}) {
  const [rating, setRating] = useState(existingReview?.rating || 5);
  const [comment, setComment] = useState(existingReview?.comment || "");
  const [loading, setLoading] = useState(false);
  const isEditing = !!existingReview;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const url = isEditing 
        ? `http://localhost:5000/reviews/${existingReview.id}` 
        : "http://localhost:5000/reviews";
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ event_id: eventId, rating, comment }),
      });

      if (!response.ok) throw new Error("Gagal menyimpan ulasan");
      onSuccess();
      onClose();
    } catch (e: any) { alert(e.message); }
    finally { setLoading(false); }
  };

  const handleDelete = async () => {
    if (!confirm("Hapus ulasan ini?")) return;
    try {
      const response = await fetch(`http://localhost:5000/reviews/${existingReview?.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (!response.ok) throw new Error("Gagal menghapus");
      onSuccess();
      onClose();
    } catch (e: any) { alert(e.message); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}>
      <div className="w-full max-w-sm rounded-3xl p-6 shadow-2xl" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
        <h3 className="text-lg font-bold mb-1">{isEditing ? "Ulasan Anda" : `Rate ${eventTitle}`}</h3>
        
        <div className="flex justify-center mb-6">
          <StarRating rating={rating} setRating={setRating} />
        </div>

        <textarea
          className="w-full p-4 rounded-xl border mb-6 text-sm outline-none"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border">Batal</button>
          {isEditing && (
            <button onClick={handleDelete} className="px-4 py-3 rounded-xl bg-red-500 text-white font-bold">Hapus</button>
          )}
          <button 
            onClick={handleSubmit} 
            disabled={loading}
            className="flex-1 py-3 rounded-xl bg-[var(--accent)] text-white font-bold disabled:opacity-50"
          >
            {loading ? "Menyimpan..." : (isEditing ? "Update" : "Kirim")}
          </button>
        </div>
      </div>
    </div>
  );
}
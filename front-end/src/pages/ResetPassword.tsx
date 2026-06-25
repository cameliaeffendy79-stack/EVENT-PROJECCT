import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../lib/api";

export default function ResetPassword() {
  const { token } = useParams(); // Mengambil token dari URL
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, newPassword });
      alert("Password berhasil diperbarui! Silakan login.");
      navigate("/login");
    } catch (error: any) {
      alert(error.response?.data?.message || "Token tidak valid atau kadaluwarsa");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-8 border rounded-2xl bg-white shadow-sm">
      <h2 className="text-2xl font-bold mb-6">Set Password Baru</h2>
      <form onSubmit={handleReset} className="space-y-4">
        <input
          type="password"
          placeholder="Masukkan password baru"
          className="w-full px-4 py-3 rounded-xl border outline-none"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <button 
          disabled={loading}
          className="w-full py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition"
        >
          {loading ? "Memproses..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
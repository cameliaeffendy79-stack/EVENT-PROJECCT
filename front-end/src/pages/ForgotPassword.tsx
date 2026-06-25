import { useState } from "react";
import api from "../lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  try {
    // Cukup gunakan endpoint-nya saja
    const res = await api.post("/auth/forgot-password", { email }); 
    setMessage(res.data.message);
  } catch (error: any) {
    setMessage(error.response?.data?.message || "Terjadi kesalahan");
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="max-w-md mx-auto mt-20 p-8 border rounded-2xl bg-white shadow-sm">
      <h2 className="text-2xl font-bold mb-2">Lupa Password?</h2>
      <p className="text-gray-500 mb-6 text-sm">Masukkan email Anda untuk menerima link reset.</p>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          placeholder="email@example.com"
          className="w-full px-4 py-3 rounded-xl border outline-none"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button 
          disabled={loading}
          className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
        >
          {loading ? "Mengirim..." : "Kirim Link Reset"}
        </button>
      </form>
      {message && <p className="mt-4 text-center text-sm text-blue-600 font-medium">{message}</p>}
    </div>
  );
}
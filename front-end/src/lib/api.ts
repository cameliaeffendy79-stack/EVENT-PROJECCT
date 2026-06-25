import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000", // atau URL API back-end Anda
});

// 🛠️ TAMBAHKAN KODE INI DI FILE API ANDA:
api.interceptors.request.use(
  (config) => {
    // Ambil token dari localStorage (sesuaikan nama key-nya, misal 'token' atau 'jwt')
    const token = localStorage.getItem("token"); 
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
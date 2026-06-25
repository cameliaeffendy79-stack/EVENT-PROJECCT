import { useEffect, useState } from "react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { getMyPoints } from "../services/pointService";
import { useNavigate } from "react-router-dom";

interface User {
  id: number;
  name: string;
  email: string;
  role: "CUSTOMER" | "ORGANIZER";
  referral_code?: string;
  profile_picture?: string;
}

/* ===================== FIELD ===================== */
function Field({
  label, value, onChange, disabled, type = "text",
}: {
  label: string; value: string; onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean; type?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text)", opacity: 0.55 }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
        style={{
          background: disabled ? "var(--code-bg)" : "var(--bg)",
          border: "1px solid var(--border)",
          color: disabled ? "var(--text)" : "var(--text-h)",
          opacity: disabled ? 0.6 : 1,
        }}
      />
    </div>
  );
}

/* ===================== SECTION CARD ===================== */
function SectionCard({ title, subtitle, children }: {
  title: string; subtitle?: string; children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl p-6 flex flex-col gap-5"
      style={{ background: "var(--bg)", border: "1px solid var(--border)", boxShadow: "var(--shadow)" }}>
      <div>
        <p className="text-sm font-semibold" style={{ color: "var(--text-h)" }}>{title}</p>
        {subtitle && <p className="text-xs mt-0.5" style={{ color: "var(--text)", opacity: 0.55 }}>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/* ===================== MAIN PAGE ===================== */
export default function Profile() {
  const { updateUser } = useAuth();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [points, setPoints] = useState(0);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [deleting, setDeleting] = useState(false);
 

  const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };

  useEffect(() => {
    Promise.all([
      api.get("/auth/me", { headers }).then(r => setUser(r.data.data)).catch(console.error),
      getMyPoints().then(d => setPoints(d.activePoints)).catch(console.error),
    ]).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch("/auth/profile", { name: user?.name }, { headers });
      if (user) updateUser(user);
      alert("Profile updated");
    } catch (error) {
      console.error(error);
      alert("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!oldPassword || !newPassword) return alert("Fill all password fields");
    setChangingPw(true);
    try {
      await api.patch("/auth/change-password", { oldPassword, newPassword }, { headers });
      alert("Password changed");
      setOldPassword("");
      setNewPassword("");
    } catch (e: any) {
      alert(e.response?.data?.message || "Failed");
    } finally {
      setChangingPw(false);
    }
  };

  const handleDelete = async () => {
    if (!deletePassword) return alert("Enter your password");
    if (!window.confirm("Delete your account? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await api.delete("/auth/delete-account", { headers, data: { password: deletePassword } });
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/register";
    } catch (e: any) {
      alert(e.response?.data?.message || "Failed");
    } finally {
      setDeleting(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await api.patch("/users/profile-picture", formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setUser(res.data.data);
      updateUser(res.data.data);
      alert("Profile picture updated");
    } catch (error) {
      console.error(error);
      alert("Upload failed");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: "var(--bg)" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 animate-spin"
            style={{ borderColor: "var(--accent-border)", borderTopColor: "var(--accent)" }} />
          <p className="text-sm" style={{ color: "var(--text)", opacity: 0.6 }}>Loading profile…</p>
        </div>
      </div>
    );
  }

  if (!user) return <div className="p-10 text-sm" style={{ color: "var(--text)" }}>User not found</div>;

  return (
    <div className="min-h-screen py-10 px-4" style={{ background: "var(--bg)" }}>
      <div className="max-w-lg mx-auto flex flex-col gap-5">

        {/* Page title with relative container for the back button */}
        <div className="mb-2 relative">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:scale-105"
            style={{ 
              background: "var(--bg)", 
              border: "1px solid var(--border)", 
              color: "var(--text-h)",
              boxShadow: "var(--shadow)" 
            }}
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="text-center md:text-left">
            <p className="text-lg font-semibold" style={{ color: "var(--text-h)" }}>My Profile</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text)", opacity: 0.55 }}>Manage your account information</p>
          </div>
        </div>

        {/* Profile card */}
        <SectionCard title="Account" subtitle="Your public info">
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="relative w-20 h-20">
              {user.profile_picture ? (
                <img src={user.profile_picture} alt="avatar"
                  className="w-20 h-20 rounded-full object-cover"
                  style={{ border: "2px solid var(--border)" }} />
              ) : (
                <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold"
                  style={{ background: "var(--accent-bg)", color: "var(--accent)", border: "2px solid var(--accent-border)" }}>
                  {user.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <label className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 hover:opacity-100 transition cursor-pointer"
                style={{ background: "rgba(0,0,0,0.4)" }}>
                <span className="material-symbols-outlined text-white text-[20px]">photo_camera</span>
                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
              </label>
            </div>

            <div className="text-center">
              <p className="text-sm font-semibold" style={{ color: "var(--text-h)" }}>{user.name}</p>
              <p className="text-xs" style={{ color: "var(--text)", opacity: 0.55 }}>{user.email}</p>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase"
                style={{ background: "var(--accent-bg)", color: "var(--accent)" }}>
                {user.role}
              </span>
            </div>

            <div className="flex items-center justify-center gap-8 w-full mt-1 pt-4"
              style={{ borderTop: "1px solid var(--border)" }}>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wide mb-1" style={{ color: "var(--text)", opacity: 0.5 }}>Points</p>
                <p className="text-xl font-semibold" style={{ color: "var(--accent)" }}>{points.toLocaleString()}</p>
              </div>
              <div className="w-px h-10" style={{ background: "var(--border)" }} />
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wide mb-1" style={{ color: "var(--text)", opacity: 0.5 }}>Referral</p>
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold" style={{ background: "var(--code-bg)", color: "var(--text-h)" }}>
                    {user.referral_code || "—"}
                  </span>
                  {user.referral_code && (
                    <button
                      onClick={() => { navigator.clipboard.writeText(user.referral_code!); alert("Copied!"); }}
                      className="p-1.5 rounded-lg transition-all"
                      style={{ border: "1px solid var(--border)", color: "var(--text)" }}>
                      <span className="material-symbols-outlined text-[15px]">content_copy</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Field label="Full Name" value={user.name}
              onChange={(e) => setUser({ ...user, name: e.target.value })} />
            <Field label="Email" value={user.email} disabled />
            <Field label="Role" value={user.role} disabled />
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            {saving ? "Saving…" : "Save Profile"}
          </button>
        </SectionCard>

        <SectionCard title="Change Password" subtitle="Choose a strong password">
          <div className="flex flex-col gap-3">
            <Field label="Current Password" type="password" value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)} />
            <Field label="New Password" type="password" value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <button
            onClick={handlePasswordChange}
            disabled={changingPw}
            className="w-full py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
            style={{ border: "1px solid var(--border)", color: "var(--text-h)", background: "transparent" }}
          >
            {changingPw ? "Changing…" : "Change Password"}
          </button>
        </SectionCard>

        <SectionCard title="Delete Account" subtitle="Permanent — this cannot be undone">
          <Field label="Confirm Password" type="password" value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)} />
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-full py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-50"
            style={{ border: "1px solid rgba(239,68,68,0.4)", color: "#dc2626", background: "rgba(239,68,68,0.06)" }}
          >
            {deleting ? "Deleting…" : "Delete Account"}
          </button>
        </SectionCard>
      </div>
    </div>
  );
}
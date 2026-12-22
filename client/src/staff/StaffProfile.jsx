import { useEffect, useState } from "react";
import { CheckCircle2, HardHat, Loader2, Mail, Phone, Save, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import { staffApi } from "../services/api";

export default function StaffProfile() {
  const { user, updateUserProfile } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    setName(user?.name || "");
    setPhone(user?.phone || "");
  }, [user]);

  useEffect(() => {
    staffApi
      .stats()
      .then((res) => setStats(res?.stats || null))
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile({ name: name.trim(), phone: phone.trim() });
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-display font-bold text-ink-primary">Staff Profile</h1>
        <p className="text-sm text-ink-secondary">
          Manage your contact information and view your complaint resolution record.
        </p>
      </div>

      <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center text-xl font-bold shrink-0">
            {user?.name?.[0]?.toUpperCase() || "S"}
          </div>
          <div>
            <h2 className="text-lg font-bold font-display text-ink-primary">{user?.name}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary mt-0.5">
              <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                <HardHat size={12} />
                {user?.staffRole || "Mess Worker"}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-semibold">
                <CheckCircle2 size={12} />
                Active Account
              </span>
            </div>
          </div>
        </div>

        <div className="text-xs text-ink-muted space-y-1">
          <p className="flex items-center gap-1.5">
            <Mail size={13} />
            {user?.email}
          </p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck size={13} />
            Role controlled by Mess Admin
          </p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card text-center">
            <p className="text-xs text-ink-muted">Assigned Tickets</p>
            <p className="text-2xl font-display font-bold text-ink-primary mt-1">{stats.totalAssigned}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-ink-muted">Awaiting Admin Approval</p>
            <p className="text-2xl font-display font-bold text-amber-700 mt-1">{stats.awaitingApproval}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs text-ink-muted">Approved Resolutions</p>
            <p className="text-2xl font-display font-bold text-emerald-700 mt-1">{stats.approvedComplaints}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="card space-y-4">
        <h3 className="text-base font-bold font-display text-ink-primary">Edit Contact Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field pl-10"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
              Contact Phone
            </label>
            <div className="relative">
              <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="input-field pl-10"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary text-xs inline-flex items-center gap-1.5"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

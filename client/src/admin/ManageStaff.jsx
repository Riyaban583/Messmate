import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  HardHat,
  Loader2,
  Mail,
  Phone,
  Plus,
  Power,
  ShieldAlert,
  UserPlus,
  X,
} from "lucide-react";
import { adminStaffApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/formatDate";

const STAFF_ROLES = [
  "Mess Worker",
  "Mess Supervisor",
  "Mess In-Charge",
  "Cook / Chef",
  "Helper / Cleaner",
];

const emptyForm = {
  name: "",
  email: "",
  password: "",
  staffRole: "Mess Worker",
  phone: "",
};

export default function ManageStaff() {
  const toast = useToast();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [selectedStaffComplaints, setSelectedStaffComplaints] = useState(null);
  const [loadingComplaints, setLoadingComplaints] = useState(false);

  const loadStaff = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminStaffApi.list();
      setStaffList(res?.staff || []);
    } catch (err) {
      setError(err.message || "Failed to load staff members.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const openCreateModal = () => {
    setEditingStaff(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (member) => {
    setEditingStaff(member);
    setForm({
      name: member.name || "",
      email: member.email || "",
      password: "",
      staffRole: member.staffRole || "Mess Worker",
      phone: member.phone || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    if (!editingStaff && form.password.length < 12) {
      toast.error("Password must be at least 12 characters.");
      return;
    }
    if (editingStaff && form.password && form.password.length < 12) {
      toast.error("New password must be at least 12 characters.");
      return;
    }

    setSaving(true);
    try {
      if (editingStaff) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          staffRole: form.staffRole,
          phone: form.phone.trim(),
        };
        if (form.password) payload.password = form.password;
        await adminStaffApi.update(editingStaff.id, payload);
        toast.success("Staff details updated.");
      } else {
        await adminStaffApi.create({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          staffRole: form.staffRole,
          phone: form.phone.trim(),
        });
        toast.success("Staff member created.");
      }
      setShowModal(false);
      await loadStaff();
    } catch (err) {
      toast.error(err.message || "Could not save staff member.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (member) => {
    try {
      const nextState = !member.isActive;
      await adminStaffApi.updateStatus(member.id, nextState);
      toast.success(nextState ? `${member.name} activated.` : `${member.name} deactivated.`);
      setStaffList((prev) =>
        prev.map((s) => (s.id === member.id ? { ...s, isActive: nextState } : s))
      );
    } catch (err) {
      toast.error(err.message || "Failed to update staff status.");
    }
  };

  const handleViewComplaints = async (member) => {
    setLoadingComplaints(true);
    setSelectedStaffComplaints({ member, complaints: [] });
    try {
      const res = await adminStaffApi.complaints(member.id);
      setSelectedStaffComplaints({ member, complaints: res?.complaints || [] });
    } catch (err) {
      toast.error(err.message || "Failed to fetch staff workload.");
      setSelectedStaffComplaints(null);
    } finally {
      setLoadingComplaints(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      <div className="card-glow flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
            <HardHat size={14} />
            <span>Mess Operations Team</span>
          </div>
          <h1 className="text-h1 pt-1">Staff Management</h1>
          <p className="text-body-sm">
            Add mess workers, supervisors, and Mess Mam / Mess In-Charge accounts, and monitor live complaint workload.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-primary text-xs inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <UserPlus size={15} />
          <span>Add Staff Member</span>
        </button>
      </div>

      {error && (
        <div className="card border-rose-200 bg-rose-50 text-rose-800 text-sm flex items-center gap-2">
          <ShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-52 rounded-2xl bg-white border border-border" />
          ))}
        </div>
      ) : !staffList.length ? (
        <div className="card text-center py-12 space-y-3">
          <HardHat size={34} className="mx-auto text-ink-muted" />
          <p className="text-sm font-bold text-ink-primary">No Mess Staff Accounts Yet</p>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            Create staff accounts for mess workers, supervisors, and Mess In-Charge so they can accept complaints and upload resolution proof.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn-primary text-xs inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>Add First Staff Account</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {staffList.map((member) => {
            const w = member.workload || {};
            return (
              <div
                key={member.id}
                className={`card flex flex-col justify-between gap-4 ${
                  !member.isActive ? "opacity-75 bg-surface-muted/40" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-base shrink-0">
                        {member.name?.[0]?.toUpperCase() || "S"}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-ink-primary truncate">{member.name}</h3>
                        <p className="text-xs font-medium text-amber-800">{member.staffRole}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                        member.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {member.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="text-xs text-ink-secondary space-y-1">
                    <p className="flex items-center gap-1.5 truncate">
                      <Mail size={12} className="text-ink-muted shrink-0" />
                      <span className="truncate">{member.email}</span>
                    </p>
                    {member.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone size={12} className="text-ink-muted shrink-0" />
                        <span>{member.phone}</span>
                      </p>
                    )}
                  </div>

                  {/* Workload Breakdown */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/70 text-center">
                    <div className="p-2 rounded-xl bg-surface-muted/60">
                      <p className="text-[10px] text-ink-muted">Assigned</p>
                      <p className="text-sm font-bold text-ink-primary">{w.totalAssigned || 0}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-amber-50/80">
                      <p className="text-[10px] text-amber-800">Pending Approval</p>
                      <p className="text-sm font-bold text-amber-800">{w.awaitingApproval || 0}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-50/80">
                      <p className="text-[10px] text-emerald-800">Approved</p>
                      <p className="text-sm font-bold text-emerald-800">{w.approved || 0}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/70">
                  <button
                    type="button"
                    onClick={() => handleViewComplaints(member)}
                    className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ClipboardList size={13} />
                    <span>View Tickets</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(member)}
                      className="p-1.5 rounded-lg border border-border text-ink-secondary hover:text-ink-primary hover:bg-surface-muted cursor-pointer"
                      title="Edit Staff"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(member)}
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        member.isActive
                          ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                          : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      }`}
                      title={member.isActive ? "Deactivate Staff" : "Activate Staff"}
                    >
                      <Power size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 backdrop-blur-xs p-4">
          <div className="card w-full max-w-md space-y-4 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold font-display text-ink-primary">
                {editingStaff ? "Edit Staff Member" : "Add New Mess Staff"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink-primary cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Sunita Devi"
                  className="input-field text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="e.g., sunita.staff@hostel.edu"
                  className="input-field text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">Staff Role</label>
                  <select
                    value={form.staffRole}
                    onChange={(e) => setForm({ ...form, staffRole: e.target.value })}
                    className="input-field text-sm"
                  >
                    {STAFF_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1">Phone (optional)</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">
                  {editingStaff ? "Reset Password (leave blank to keep current)" : "Password (min 12 chars)"}
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 12 characters"
                  className="input-field text-sm"
                  required={!editingStaff}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary text-xs inline-flex items-center gap-1.5"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  <span>{saving ? "Saving..." : editingStaff ? "Update Staff" : "Create Staff"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Staff Complaints Modal */}
      {selectedStaffComplaints && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 backdrop-blur-xs p-4">
          <div className="card w-full max-w-2xl max-h-[82vh] flex flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold font-display text-ink-primary">
                  Complaints Handled by {selectedStaffComplaints.member.name}
                </h3>
                <p className="text-xs text-ink-muted">{selectedStaffComplaints.member.staffRole}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStaffComplaints(null)}
                className="p-1 rounded-lg text-ink-muted hover:text-ink-primary cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-3">
              {loadingComplaints ? (
                <p className="text-xs text-ink-muted text-center py-8">Loading complaints...</p>
              ) : !selectedStaffComplaints.complaints.length ? (
                <p className="text-xs text-ink-muted text-center py-8">No complaints assigned to this staff member yet.</p>
              ) : (
                selectedStaffComplaints.complaints.map((c) => (
                  <div key={c.id} className="p-3 rounded-xl border border-border bg-surface-muted/40 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-ink-muted">{c.id}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-sm font-semibold text-ink-primary">{c.title}</p>
                    <p className="text-xs text-ink-secondary line-clamp-2">{c.description}</p>
                    <p className="text-[11px] text-ink-muted">
                      Category: {c.category} · Submitted {formatDate(c.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

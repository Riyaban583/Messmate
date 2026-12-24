import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { isSchoolEmail, isCollegeStudentEmail } from "../utils/validateEmail";
import {
  UtensilsCrossed,
  Eye,
  EyeOff,
  Loader2,
  Check,
  ShieldAlert,
  UserCheck,
  HardHat,
  ShieldCheck,
} from "lucide-react";

const STAFF_POSITIONS = [
  "Mess Worker",
  "Mess Supervisor",
  "Mess In-Charge",
  "Cook / Chef",
  "Helper / Cleaner",
];

const ADMIN_POSITIONS = [
  "Mess Warden",
  "Hostel Warden",
  "Mess Secretary",
  "Assistant Warden",
  "Mess Manager",
];

const getRoleHome = (role) => {
  if (role === "admin") return "/admin";
  if (role === "staff") return "/staff";
  return "/";
};

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRoleParam = searchParams.get("role");
  const initialRole = ["student", "staff", "admin"].includes(initialRoleParam)
    ? initialRoleParam
    : "student";

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    roomNumber: "",
    staffPosition: STAFF_POSITIONS[0],
    adminPosition: ADMIN_POSITIONS[0],
    phone: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const pass = form.password;
  const isMinLength = pass.length >= 12;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Name, email, and password are required.");
      return;
    }

    const basicEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
    const requiresInstitutionalEmail = role === "student" || role === "admin";
    const studentEmailValid = role === "student" ? isCollegeStudentEmail(form.email) : true;
    if (
      !basicEmailValid ||
      (role === "admin" && !isSchoolEmail(form.email)) ||
      (role === "student" && !studentEmailValid)
    ) {
      setError(
        role === "student"
          ? "Use your college student email format: name.yearbranchroll@rtu.ac.in (example: shahanaj.23cse454@rtu.ac.in)."
          : requiresInstitutionalEmail
            ? "Invalid email format. Only official institutional email addresses are permitted."
            : "Please enter a valid email address (e.g. messstaff@gmail.com)."
      );
      return;
    }

    if (form.password.length < 12) {
      setError("Password must be at least 12 characters long.");
      return;
    }
    if (new TextEncoder().encode(form.password).length > 72) {
      setError("Password must be no more than 72 UTF-8 bytes.");
      return;
    }

    const position = role === "staff" ? form.staffPosition : role === "admin" ? form.adminPosition : "";

    setError("");
    setLoading(true);

    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role,
        roomNumber: role === "student" ? form.roomNumber.trim() : "",
        staffRole: position,
        phone: role !== "student" ? form.phone.trim() : "",
      });

      if (user) {
        toast.success("Account created successfully! Welcome to MessMate.");
        navigate(getRoleHome(user.role));
      }
    } catch (err) {
      const msg = err.message || "Failed to create account. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 animate-fade-in">
      <div className="card w-full max-w-md space-y-6 shadow-xl border-border/80 bg-white/95">
        <div className="text-center space-y-2">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 items-center justify-center text-white shadow-lg shadow-primary-500/30 mb-1">
            <UtensilsCrossed size={24} />
          </div>
          <h1 className="text-2xl font-bold font-display text-ink-primary">Create Account</h1>
          <p className="text-sm text-ink-secondary">
            {role === "staff"
              ? "Mess Staff Registration & Complaint Resolution Portal"
              : role === "admin"
                ? "Mess Administration Registration Portal"
                : "Student Registration & Dining Feedback Portal"}
          </p>
        </div>

        {/* 3-Role Switcher */}
        <div className="grid grid-cols-3 bg-surface-muted p-1 rounded-2xl border border-border/70 gap-1">
          <button
            type="button"
            onClick={() => {
              setRole("student");
              setError("");
            }}
            className={`flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 rounded-xl transition-all cursor-pointer ${
              role === "student"
                ? "bg-white text-primary shadow-xs border border-border/50"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <UserCheck size={15} />
            <span>Student</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRole("staff");
              setError("");
            }}
            className={`flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 rounded-xl transition-all cursor-pointer ${
              role === "staff"
                ? "bg-white text-amber-700 shadow-xs border border-border/50"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <HardHat size={15} />
            <span>Mess Staff</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRole("admin");
              setError("");
            }}
            className={`flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 rounded-xl transition-all cursor-pointer ${
              role === "admin"
                ? "bg-white text-secondary shadow-xs border border-border/50"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <ShieldCheck size={15} />
            <span>Admin</span>
          </button>
        </div>

        {/* Google Sign In Option for Students */}
        {role === "student" && (
          <div className="space-y-3">
            <GoogleSignInButton
              role="student"
              onSuccess={() => {
                toast.success("Signed in with Google successfully!");
                navigate("/");
              }}
              onError={(msg) => {
                setError(msg);
                toast.error(msg);
              }}
            />

            <div className="relative flex items-center justify-center my-3">
              <div className="border-t border-border/80 w-full"></div>
              <span className="bg-white px-3 text-xs font-semibold text-ink-muted uppercase tracking-wider absolute">
                OR REGISTER WITH EMAIL
              </span>
            </div>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={update("name")}
              className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
              placeholder={role === "student" ? "Aarav Sharma" : "e.g. Sunita Sharma"}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1.5">
              {role === "staff" ? "Email Address (Gmail / Personal Email) *" : "Institutional Email *"}
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={update("email")}
              className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
              placeholder={
                role === "admin"
                  ? "admin@hostel.edu"
                  : role === "staff"
                    ? "messstaff@gmail.com"
                    : "shahanaj.23cse454@rtu.ac.in"
              }
            />
          </div>

          {role === "student" ? (
            <div>
              <label className="text-xs font-semibold text-ink-secondary block mb-1.5">
                Hostel Room Number (Optional)
              </label>
              <input
                type="text"
                value={form.roomNumber}
                onChange={update("roomNumber")}
                className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
                placeholder="e.g. Block-A Room 302"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-ink-secondary block mb-1.5">
                  {role === "staff" ? "Staff Position *" : "Admin Position *"}
                </label>
                <select
                  value={role === "staff" ? form.staffPosition : form.adminPosition}
                  onChange={update(role === "staff" ? "staffPosition" : "adminPosition")}
                  className="w-full bg-surface-muted/40 border border-border rounded-xl px-3 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
                >
                  {(role === "staff" ? STAFF_POSITIONS : ADMIN_POSITIONS).map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-secondary block mb-1.5">
                  Phone Number (Optional)
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={update("phone")}
                  className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
                  placeholder="+91 98XXXXXXXX"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1.5">
              Password *
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={12}
                maxLength={72}
                value={form.password}
                onChange={update("password")}
                className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 pr-10 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
                placeholder="At least 12 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary p-1 cursor-pointer"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {form.password && (
              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center text-[11px] text-ink-muted">
                  <span className="flex items-center gap-1">
                    {isMinLength ? (
                      <Check size={12} className="text-emerald-600" />
                    ) : (
                      <ShieldAlert size={12} className="text-rose-500" />
                    )}
                    At least 12 characters; maximum 72 UTF-8 bytes
                  </span>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium p-3 rounded-xl">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 rounded-xl font-semibold shadow-md shadow-primary-500/25 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <span>
                {role === "staff"
                  ? "Register Mess Staff Account"
                  : role === "admin"
                    ? "Register Admin Account"
                    : "Register Student Account"}
              </span>
            )}
          </button>
        </form>

        <p className="text-xs text-ink-secondary text-center pt-2">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

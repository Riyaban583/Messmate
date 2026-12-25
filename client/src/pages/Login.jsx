import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { isSchoolEmail, isCollegeStudentEmail } from "../utils/validateEmail";
import { UtensilsCrossed, Eye, EyeOff, ShieldCheck, UserCheck, HardHat, Loader2 } from "lucide-react";

const getRoleHome = (userRole) => {
  if (userRole === "admin") return "/admin";
  if (userRole === "staff") return "/staff";
  return "/dashboard";
};

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    const basicEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const requiresInstitutionalEmail = role === "student" || role === "admin";
    const studentEmailValid = role === "student" ? isCollegeStudentEmail(email) : true;
    if (
      !basicEmailValid ||
      (role === "admin" && !isSchoolEmail(email)) ||
      (role === "student" && !studentEmailValid)
    ) {
      setError(
        role === "student"
          ? "Use your college student email format: name.yearbranchroll@rtu.ac.in (example: shahanaj.23cse454@rtu.ac.in)."
          : requiresInstitutionalEmail
            ? "Please use an official institutional email."
            : "Please enter a valid email address (e.g. staff@gmail.com)."
      );
      return;
    }
    setError("");
    setLoading(true);

    try {
      const user = await login({ email, password, role });
      if (user) {
        toast.success(`Welcome back, ${user.name || "User"}!`);
        navigate(getRoleHome(user.role));
      }
    } catch (err) {
      const msg = err.message || "Failed to log in. Please check your credentials.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-4 sm:py-8 animate-fade-in">
      <div className="w-full max-w-5xl grid lg:grid-cols-[0.85fr_1.15fr] overflow-hidden rounded-3xl border border-border/80 bg-white shadow-[0_24px_70px_-32px_rgba(28,27,25,0.35)]">
        <aside className="hidden lg:flex relative flex-col justify-between p-9 bg-surface-dark text-white overflow-hidden">
          <div className="absolute -left-16 -top-20 w-64 h-64 rounded-full bg-primary/25 blur-3xl" />
          <div className="absolute -bottom-20 -right-16 w-72 h-72 rounded-full bg-secondary/25 blur-3xl" />
          <div className="relative">
            <div className="inline-flex w-11 h-11 rounded-2xl bg-white/10 border border-white/15 items-center justify-center">
              <UtensilsCrossed size={21} />
            </div>
            <p className="mt-7 text-xs font-bold uppercase tracking-[0.22em] text-white/55">MessMate Portal</p>
            <h2 className="mt-3 max-w-sm text-3xl font-display font-bold leading-tight">
              Better meals start with clear feedback.
            </h2>
          </div>
          <div className="relative space-y-3 text-sm text-white/75">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <UserCheck size={17} className="text-primary-200" />
              <span>Rate daily dishes and track meal quality</span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <HardHat size={17} className="text-amber-300" />
              <span>Resolve complaints with visible progress</span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <ShieldCheck size={17} className="text-emerald-300" />
              <span>Secure, role-based access for every user</span>
            </div>
          </div>
        </aside>

        <div className="card m-2 sm:m-3 w-full max-w-none space-y-6 border-0 shadow-none bg-white">
        <div className="text-center space-y-2">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 items-center justify-center text-white shadow-lg shadow-primary-500/30 mb-1">
            <UtensilsCrossed size={24} />
          </div>
          <h1 className="text-2xl font-bold font-display text-ink-primary">Log in to MessMate</h1>
          <p className="text-sm text-ink-secondary">Hostel Mess Menu, Complaints & Resolution Portal</p>
        </div>

        {/* Role Toggle Switcher */}
        <div className="grid grid-cols-3 bg-surface-muted p-1 rounded-2xl border border-border/70 gap-1">
          <button
            type="button"
            onClick={() => setRole("student")}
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
            onClick={() => setRole("staff")}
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
            onClick={() => setRole("admin")}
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

        {/* Google OAuth Option (Student & Admin institutional accounts) */}
        {role !== "staff" && (
          <div className="space-y-3">
            <GoogleSignInButton
              role={role}
              onSuccess={() => {
                toast.success("Signed in with Google successfully!");
                navigate(getRoleHome(role));
              }}
              onError={(msg) => {
                setError(msg);
                toast.error(msg);
              }}
            />

            <div className="relative flex items-center justify-center my-3">
              <div className="border-t border-border/80 w-full"></div>
              <span className="bg-white px-3 text-xs font-semibold text-ink-muted uppercase tracking-wider absolute">OR</span>
            </div>
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-ink-secondary block mb-1.5" htmlFor="email">
              {role === "staff" ? "Email Address (Gmail / Personal Email)" : "Institutional Email"}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
              placeholder={
                role === "admin"
                  ? "admin@hostel.edu"
                  : role === "staff"
                    ? "staff@gmail.com"
                    : "shahanaj.23cse454@rtu.ac.in"
              }
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-ink-secondary" htmlFor="password">
                Password
              </label>
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-surface-muted/40 border border-border rounded-xl px-3.5 py-2.5 pr-10 text-sm text-ink-primary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-500/20 transition-all"
                placeholder="••••••••"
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
                <span>Authenticating...</span>
              </>
            ) : (
              <span>
                Log in to {role === "admin" ? "Admin Hub" : role === "staff" ? "Mess Staff Portal" : "Student Portal"}
              </span>
            )}
          </button>
        </form>

        <p className="text-xs text-ink-secondary text-center pt-2">
          Need an account?{" "}
          <Link to={`/register?role=${role}`} className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </div>
      </div>
    </div>
  );
}

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import NotificationBell from "./NotificationBell";
import {
  UtensilsCrossed,
  CalendarDays,
  Star,
  AlertCircle,
  Lightbulb,
  LayoutDashboard,
  LogOut,
  BarChart3,
  ShieldCheck,
  Users,
  ClipboardCheck,
  Bell,
  UserCircle2,
  HardHat,
} from "lucide-react";

const studentLinks = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/menu", label: "Today's Menu", icon: UtensilsCrossed },
  { to: "/weekly-menu", label: "Weekly Menu", icon: CalendarDays },
  { to: "/feedback", label: "Feedback", icon: Star },
  { to: "/complaints", label: "Complaints", icon: AlertCircle },
  { to: "/suggestions", label: "Suggestions", icon: Lightbulb },
];

const staffLinks = [
  { to: "/staff", label: "Overview", icon: LayoutDashboard },
  { to: "/staff/complaints", label: "Complaints", icon: AlertCircle },
  { to: "/staff/menu", label: "Mess Menu", icon: CalendarDays },
  { to: "/staff/notifications", label: "Notifications", icon: Bell },
  { to: "/staff/profile", label: "Profile", icon: UserCircle2 },
];

const adminLinks = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/menu", label: "Menu", icon: CalendarDays },
  { to: "/admin/complaints", label: "Complaints", icon: AlertCircle },
  { to: "/admin/approvals", label: "Approvals", icon: ClipboardCheck },
  { to: "/admin/staff", label: "Staff", icon: Users },
  { to: "/admin/suggestions", label: "Suggestions", icon: Lightbulb },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const homeRoute =
    user?.role === "admin" ? "/admin" : user?.role === "staff" ? "/staff" : "/";
  const links =
    user?.role === "admin" ? adminLinks : user?.role === "staff" ? staffLinks : studentLinks;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-border/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <NavLink to={homeRoute} className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-xs group-hover:bg-primary-hover transition-colors">
            <UtensilsCrossed size={18} />
          </div>
          <div className="leading-tight">
            <span className="font-display font-bold text-lg text-ink-primary tracking-tight block">
              MessMate
            </span>
            <span className="text-[11px] text-ink-muted hidden sm:block">
              {user?.role === "admin"
                ? "Admin Console"
                : user?.role === "staff"
                  ? "Staff Operations"
                  : "Hostel Dining Portal"}
            </span>
          </div>
        </NavLink>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1 bg-surface-muted/60 p-1 rounded-xl border border-border/60">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/" || link.to === "/admin" || link.to === "/staff"}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                    isActive
                      ? "bg-white text-ink-primary shadow-2xs border border-border/70"
                      : "text-ink-secondary hover:text-ink-primary hover:bg-white/50"
                  }`
                }
              >
                <Icon size={14} className="shrink-0" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Profile, Notifications & Logout */}
        <div className="flex items-center gap-2">
          <NotificationBell
            onNavigateComplaint={(complaintId) =>
              navigate(
                user?.role === "admin"
                  ? "/admin/approvals"
                  : user?.role === "staff"
                    ? `/staff/complaints?ticket=${encodeURIComponent(complaintId)}`
                    : "/complaints"
              )
            }
          />
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-surface-muted/50 border border-border/60">
            <div className="w-7 h-7 rounded-lg bg-primary-50 text-primary border border-primary-100 flex items-center justify-center text-xs font-bold">
              {user?.name ? user.name[0].toUpperCase() : "U"}
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-semibold text-ink-primary truncate max-w-[120px]">
                {user?.name || "User"}
              </p>
              <p className="text-[10px] text-ink-muted capitalize flex items-center gap-1">
                {user?.role === "admin" && <ShieldCheck size={10} className="text-secondary" />}
                {user?.role === "staff" && <HardHat size={10} className="text-amber-700" />}
                {user?.staffRole || user?.role || "student"}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-danger px-2.5 py-2 rounded-xl hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
            title="Log out"
          >
            <LogOut size={15} />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <nav className="flex lg:hidden overflow-x-auto px-3 py-2 gap-1.5 border-t border-border/60 bg-white/95 backdrop-blur-md scrollbar-none">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/" || link.to === "/admin" || link.to === "/staff"}
              className={({ isActive }) =>
                `flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap px-3 py-1.5 rounded-lg transition-colors ${
                  isActive
                    ? "bg-primary text-white shadow-2xs"
                    : "bg-surface-muted text-ink-secondary hover:bg-surface-page"
                }`
              }
            >
              <Icon size={13} />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </header>
  );
}

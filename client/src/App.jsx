
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";

import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Menu from "./pages/Menu";
import WeeklyMenu from "./pages/WeeklyMenu";
import Feedback from "./pages/Feedback";
import Complaints from "./pages/Complaints";
import Suggestions from "./pages/Suggestions";
import Home from "./pages/Home";

import AdminDashboard from "./admin/AdminDashboard";
import ManageMenu from "./admin/ManageMenu";
import ManageComplaints from "./admin/ManageComplaints";
import ManageSuggestions from "./admin/ManageSuggestions";
import Analytics from "./admin/Analytics";
import ManageStaff from "./admin/ManageStaff";
import PendingApprovals from "./admin/PendingApprovals";

import StaffLayout from "./staff/StaffLayout";
import StaffDashboard from "./staff/StaffDashboard";
import StaffComplaints from "./staff/StaffComplaints";
import StaffMenu from "./staff/StaffMenu";
import StaffNotifications from "./staff/StaffNotifications";
import StaffProfile from "./staff/StaffProfile";

const getRoleHome = (role) => {
  if (role === "admin") return "/admin";
  if (role === "staff") return "/staff";
  return "/dashboard";
};

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();

  const { pathname } = useLocation();

  useEffect(() => {
    let robotsTag = document.querySelector('meta[name="robots"]');

    if (!robotsTag) {
      robotsTag = document.createElement("meta");
      robotsTag.name = "robots";
      document.head.appendChild(robotsTag);
    }

    const privateRoutes = [
      "/login",
      "/register",
      "/dashboard",
      "/menu",
      "/weekly-menu",
      "/feedback",
      "/complaints",
      "/suggestions",
      "/staff",
      "/admin",
    ];

    const isPrivateRoute = privateRoutes.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    );

    robotsTag.content = isPrivateRoute ? "noindex, nofollow" : "index, follow";
  }, [pathname]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (role && user.role !== role) {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-surface-page font-sans text-ink-primary">
      {user && <Navbar />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<main className="max-w-7xl mx-auto px-4 sm:px-6 py-6"><Login /></main>} />
        <Route path="/register" element={<main className="max-w-7xl mx-auto px-4 sm:px-6 py-6"><Register /></main>} />

        <Route
          path="/register"
          element={
            <main className="max-w-6xl mx-auto px-4 py-6">
              <Register />
            </main>
          }
        />

        {/* Staff portal routes */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute role="staff">
              <StaffLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StaffDashboard />} />
          <Route path="complaints" element={<StaffComplaints />} />
          <Route path="menu" element={<StaffMenu />} />
          <Route path="notifications" element={<StaffNotifications />} />
          <Route path="profile" element={<StaffProfile />} />
        </Route>

        {/* Student routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute role="student">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <Dashboard />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/menu"
          element={
            <ProtectedRoute role="student">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <Menu />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/weekly-menu"
          element={
            <ProtectedRoute role="student">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <WeeklyMenu />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/feedback"
          element={
            <ProtectedRoute role="student">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <Feedback />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/complaints"
          element={
            <ProtectedRoute role="student">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <Complaints />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/suggestions"
          element={
            <ProtectedRoute role="student">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <Suggestions />
              </main>
            </ProtectedRoute>
          }
        />

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <AdminDashboard />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/menu"
          element={
            <ProtectedRoute role="admin">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <ManageMenu />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/complaints"
          element={
            <ProtectedRoute role="admin">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <ManageComplaints />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/approvals"
          element={
            <ProtectedRoute role="admin">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <PendingApprovals />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/staff"
          element={
            <ProtectedRoute role="admin">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <ManageStaff />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/suggestions"
          element={
            <ProtectedRoute role="admin">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <ManageSuggestions />
              </main>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/analytics"
          element={
            <ProtectedRoute role="admin">
              <main className="max-w-6xl mx-auto px-4 py-6">
                <Analytics />
              </main>
            </ProtectedRoute>
          }
        />

        {/* Unknown routes */}
        <Route
          path="*"
          element={
            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
              <Routes>
                {/* Student routes */}
                <Route path="/" element={<ProtectedRoute role="student"><Dashboard /></ProtectedRoute>} />
                <Route path="/menu" element={<ProtectedRoute role="student"><Menu /></ProtectedRoute>} />
                <Route path="/weekly-menu" element={<ProtectedRoute role="student"><WeeklyMenu /></ProtectedRoute>} />
                <Route path="/feedback" element={<ProtectedRoute role="student"><Feedback /></ProtectedRoute>} />
                <Route path="/complaints" element={<ProtectedRoute role="student"><Complaints /></ProtectedRoute>} />
                <Route path="/suggestions" element={<ProtectedRoute role="student"><Suggestions /></ProtectedRoute>} />

                {/* Admin routes */}
                <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/menu" element={<ProtectedRoute role="admin"><ManageMenu /></ProtectedRoute>} />
                <Route path="/admin/complaints" element={<ProtectedRoute role="admin"><ManageComplaints /></ProtectedRoute>} />
                <Route path="/admin/approvals" element={<ProtectedRoute role="admin"><PendingApprovals /></ProtectedRoute>} />
                <Route path="/admin/staff" element={<ProtectedRoute role="admin"><ManageStaff /></ProtectedRoute>} />
                <Route path="/admin/suggestions" element={<ProtectedRoute role="admin"><ManageSuggestions /></ProtectedRoute>} />
                <Route path="/admin/analytics" element={<ProtectedRoute role="admin"><Analytics /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to={getRoleHome(user?.role)} replace />} />
              </Routes>
            </main>
          }
        />
      </Routes>
    </div>
  );
}

import { Outlet } from "react-router-dom";

export default function StaffLayout() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <Outlet />
    </main>
  );
}

import { Outlet } from "react-router-dom";

export default function StaffLayout() {
  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <Outlet />
    </main>
  );
}

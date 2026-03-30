import { Outlet } from "react-router-dom";
import { NavSidebar } from "./NavSidebar";

export function AppShell() {
  return (
    <div className="flex h-screen overflow-hidden bg-background font-sans">
      <NavSidebar />
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}

import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { MessageCircle, Layers, List, TrendingUp, ChevronLeft, ChevronRight } from "lucide-react";

const navItems = [
  { path: "/conversation", label: "Conversation", icon: MessageCircle, shortcut: "1" },
  { path: "/review",       label: "Review",       icon: Layers,        shortcut: "2" },
  { path: "/history",      label: "History",       icon: List,          shortcut: "3" },
  { path: "/progress",     label: "Progress",      icon: TrendingUp,    shortcut: "4" },
];

export function NavSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  return (
    <aside
      className={cn(
        "flex flex-col border-r border-border bg-card transition-all duration-200 shrink-0",
        isCollapsed ? "w-14" : "w-52"
      )}
    >
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-border px-4 h-14">
        {!isCollapsed && (
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
            DIALEK
          </span>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1 text-muted-foreground hover:text-foreground transition-colors ml-auto"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-2">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-2.5 transition-colors",
                isActive
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}
                strokeWidth={1.5}
              />
              {!isCollapsed && (
                <>
                  <span className="flex-1 text-[13px] font-sans tracking-wide">
                    {item.label}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground/40">
                    [{item.shortcut}]
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      {!isCollapsed && (
        <div className="border-t border-border px-4 py-3">
          <div className="text-xs text-muted-foreground">
            <div className="font-mono text-[10px] uppercase tracking-wider opacity-60">A2 Level</div>
            <div className="mt-0.5 font-sans">Bobby</div>
          </div>
        </div>
      )}
    </aside>
  );
}

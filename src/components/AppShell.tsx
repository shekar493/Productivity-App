import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Code2, MessageSquare, Dumbbell, BookOpen, Target,
  CheckSquare, Trophy, Sparkles, Moon, Sun,
} from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/dsa", label: "DSA", icon: Code2 },
  { to: "/communication", label: "Communication", icon: MessageSquare },
  { to: "/fitness", label: "Fitness", icon: Dumbbell },
  { to: "/journal", label: "Journal", icon: BookOpen },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/habits", label: "Habits", icon: CheckSquare },
  { to: "/achievements", label: "Achievements", icon: Trophy },
  { to: "/coach", label: "AI Coach", icon: Sparkles },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="flex items-center gap-2 px-5 h-16 border-b border-sidebar-border">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center text-primary-foreground font-bold">
            P
          </div>
          <div>
            <div className="font-semibold leading-tight">Personal OS</div>
            <div className="text-xs text-muted-foreground">Growth Dashboard</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={toggle}
          className="m-3 flex items-center justify-center gap-2 rounded-lg border border-sidebar-border px-3 py-2 text-sm hover:bg-sidebar-accent"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between h-14 px-4 border-b border-border bg-card">
          <div className="font-semibold">Personal OS</div>
          <button onClick={toggle} className="p-2 rounded-md hover:bg-accent">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
        <nav className="md:hidden sticky bottom-0 flex justify-around border-t border-border bg-card py-2">
          {NAV.slice(0, 5).map(({ to, icon: Icon, label }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px]",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Shield,
  LayoutDashboard,
  ScanSearch,
  BarChart3,
  History,
  Gauge,
  Settings,
  User,
  Home,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const navItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Transaction Scanner", href: "/dashboard/scanner", icon: ScanSearch },
  { title: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { title: "History", href: "/dashboard/history", icon: History },
  { title: "Performance", href: "/dashboard/performance", icon: Gauge },
];

const bottomItems = [
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
  { title: "Profile", href: "/dashboard/profile", icon: User },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex flex-col w-64 h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border fixed left-0 top-0 z-40 transition-colors">
      <div className="h-16 px-6 flex items-center gap-2 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
          <Shield className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-sidebar-foreground">
          FraudShield<span className="text-blue-500 dark:text-blue-400">AI</span>
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
          Main Menu
        </p>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 relative group",
                isActive
                  ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-blue-600 to-blue-400 rounded-r-full" />
              )}
              <item.icon
                className={cn(
                  "w-5 h-5",
                  isActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "group-hover:text-blue-600 dark:group-hover:text-blue-400"
                )}
              />
              {item.title}
            </Link>
          );
        })}

        <Separator className="my-4 bg-sidebar-border" />

        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
          System
        </p>
        {bottomItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 relative group",
                isActive
                  ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-blue-600 to-blue-400 rounded-r-full" />
              )}
              <item.icon
                className={cn(
                  "w-5 h-5",
                  isActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "group-hover:text-blue-600 dark:group-hover:text-blue-400"
                )}
              />
              {item.title}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all"
        >
          <Home className="w-5 h-5" />
          Back to Overview
        </Link>
      </div>
    </aside>
  );
}

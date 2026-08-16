"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, LayoutDashboard, ScanSearch, BarChart3, History, Gauge, Settings, User, HelpCircle, LogOut } from "lucide-react";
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
  { title: "Help", href: "#", icon: HelpCircle },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex flex-col w-64 h-screen bg-gradient-to-b from-[#0B1220] to-[#111827] border-r border-white/5 fixed left-0 top-0 z-40">
      {/* Logo */}
      <div className="h-16 px-6 flex items-center gap-2 border-b border-white/5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
          <Shield className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-foreground">FraudShield<span className="text-blue-400">AI</span></span>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Main Menu</p>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 relative group",
                isActive
                  ? "bg-blue-500/10 text-blue-400"
                  : "text-muted-foreground hover:text-foreground hover:bg-blue-500/5"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-blue-600 to-blue-400 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
              )}
              <item.icon className={cn("w-5 h-5 transition-colors", isActive ? "text-blue-400" : "group-hover:text-blue-400")} />
              {item.title}
            </Link>
          );
        })}

        <Separator className="my-4 bg-white/5" />

        <p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">System</p>
        {bottomItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 relative group",
                isActive
                  ? "bg-blue-500/10 text-blue-400"
                  : "text-muted-foreground hover:text-foreground hover:bg-blue-500/5"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-blue-600 to-blue-400 rounded-r-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
              )}
              <item.icon className={cn("w-5 h-5 transition-colors", isActive ? "text-blue-400" : "group-hover:text-blue-400")} />
              {item.title}
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-3 border-t border-white/5">
        <Link href="/login" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-red-400 hover:bg-red-500/5 transition-all">
          <LogOut className="w-5 h-5" />
          Sign Out
        </Link>
      </div>
    </aside>
  );
}

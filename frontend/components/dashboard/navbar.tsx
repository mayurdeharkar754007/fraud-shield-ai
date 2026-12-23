"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Menu,
  Shield,
  LayoutDashboard,
  ScanSearch,
  BarChart3,
  History,
  Gauge,
  Settings,
  User,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";

const allNavItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Scanner", href: "/dashboard/scanner", icon: ScanSearch },
  { title: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { title: "History", href: "/dashboard/history", icon: History },
  { title: "Performance", href: "/dashboard/performance", icon: Gauge },
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
  { title: "Profile", href: "/dashboard/profile", icon: User },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const pageTitle = allNavItems.find((item) => item.href === pathname)?.title || "Dashboard";

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(
      trimmed ? `/dashboard/history?search=${encodeURIComponent(trimmed)}` : "/dashboard/history"
    );
  };

  return (
    <header className="h-16 border-b border-border bg-card/90 backdrop-blur-md shadow-xs flex items-center justify-between px-6 sticky top-0 z-30 transition-colors">
      <div className="flex items-center gap-4">
        <Sheet>
          <SheetTrigger className="lg:hidden inline-flex h-9 w-9 items-center justify-center whitespace-nowrap rounded-md text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground">
            <Menu className="w-5 h-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-64 bg-sidebar text-sidebar-foreground border-sidebar-border p-0">
            <div className="h-16 px-6 flex items-center gap-2 border-b border-sidebar-border">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-sidebar-foreground">
                FraudShield<span className="text-blue-500 dark:text-blue-400">AI</span>
              </span>
            </div>
            <nav className="px-3 py-4 space-y-1">
              {allNavItems.map((item) => {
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
          </SheetContent>
        </Sheet>

        <h1 className="text-lg font-semibold text-foreground">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-3">
        <form onSubmit={handleSearch} className="hidden md:block relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID in history..."
            className="pl-9 w-64 bg-muted/50 border-border focus:border-blue-500 h-9 text-sm text-foreground placeholder:text-muted-foreground"
          />
        </form>

        <ThemeToggle />

        <Link href="/dashboard/profile" aria-label="Project Profile">
          <Avatar className="w-8 h-8 border border-border">
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-xs font-bold">
              FS
            </AvatarFallback>
          </Avatar>
        </Link>
      </div>
    </header>
  );
}

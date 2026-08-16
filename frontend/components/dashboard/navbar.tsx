"use client";

import { Bell, Search, Menu } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Shield, LayoutDashboard, ScanSearch, BarChart3, History, Gauge, Settings, User, HelpCircle } from "lucide-react";

const allNavItems = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Scanner", href: "/dashboard/scanner", icon: ScanSearch },
  { title: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { title: "History", href: "/dashboard/history", icon: History },
  { title: "Performance", href: "/dashboard/performance", icon: Gauge },
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
  { title: "Profile", href: "/dashboard/profile", icon: User },
  { title: "Help", href: "#", icon: HelpCircle },
];

export function Navbar() {
  const pathname = usePathname();
  const pageTitle = allNavItems.find((item) => item.href === pathname)?.title || "Dashboard";

  return (
    <header className="h-16 border-b border-white/5 bg-gradient-to-b from-[#111827] to-[#1E293B] shadow-[0_4px_30px_rgba(0,0,0,0.3)] flex items-center justify-between px-6 sticky top-0 z-30">
      <div className="flex items-center gap-4">
        {/* Mobile menu */}
        <Sheet>
          <SheetTrigger className="lg:hidden inline-flex h-9 w-9 items-center justify-center whitespace-nowrap rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground">
            <Menu className="w-5 h-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-64 bg-gradient-to-b from-[#0B1220] to-[#111827] border-white/5 p-0">
            <div className="h-16 px-6 flex items-center gap-2 border-b border-white/5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-foreground">FraudShield<span className="text-blue-400">AI</span></span>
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
                      isActive ? "bg-blue-500/10 text-blue-400" : "text-muted-foreground hover:text-foreground hover:bg-blue-500/5"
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
          </SheetContent>
        </Sheet>

        <h1 className="text-lg font-semibold">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="hidden md:block relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            className="pl-9 w-64 bg-white/5 border-white/10 focus:border-blue-500 h-9 text-sm"
          />
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5 text-muted-foreground" />
          <Badge className="absolute -top-0.5 -right-0.5 w-4 h-4 p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-0">
            3
          </Badge>
        </Button>

        {/* Avatar */}
        <Avatar className="w-8 h-8 border border-white/10">
          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-xs font-bold">
            FS
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}

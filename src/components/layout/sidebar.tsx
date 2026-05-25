"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, LayoutDashboard, SearchCode, Wrench, History, Github } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Deep Analyzer", href: "/analyzer", icon: SearchCode },
  { name: "The Armory", href: "/tools", icon: Wrench },
  { name: "History", href: "/history", icon: History },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border/50 bg-background/80 backdrop-blur-2xl">
      <div className="flex h-16 shrink-0 items-center px-6 border-b border-border/50">
        <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
          <div className="p-1.5 bg-primary/10 rounded-lg">
             <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <h1 className="font-headline text-xl font-bold tracking-tight">CodeGuardian</h1>
        </Link>
      </div>
      
      <nav className="flex-1 space-y-2 px-4 py-6">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300",
                isActive 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <item.icon className={cn("h-5 w-5 transition-transform duration-300", isActive ? "scale-110" : "group-hover:scale-110")} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <a 
          href="https://github.com/FirebaseExtended/firebase-studio-prototypers" 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-all duration-300"
        >
          <Github className="h-5 w-5" />
          GitHub Repo
        </a>
      </div>
    </aside>
  );
}

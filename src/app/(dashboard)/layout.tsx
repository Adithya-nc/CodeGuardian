import { Sidebar, MobileNav } from '@/components/layout/sidebar';
import { Toaster } from '@/components/ui/toaster';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background font-body text-foreground">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Main content — pushes right of sidebar */}
      <div className="flex-1 flex flex-col min-h-screen md:ml-64 transition-all duration-300">
        {/* Mobile top bar */}
        <header className="md:hidden flex items-center gap-3 h-14 px-4 border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-40">
          <MobileNav />
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 bg-primary/10 rounded border border-primary/20 flex items-center justify-center">
              <span className="text-primary text-xs font-bold">CG</span>
            </div>
            <span className="font-headline font-semibold text-sm">CodeGuardian</span>
          </div>
          <div className="ml-auto text-xs text-muted-foreground font-code">
            ⌘K
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 flex flex-col overflow-x-hidden relative">
          {children}
        </main>
      </div>

      {/* Global Toast Notifications */}
      <Toaster />
    </div>
  );
}

import Link from 'next/link';
import { ShieldCheck, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background font-body text-foreground">
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border/50 bg-background/80 backdrop-blur-xl px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
          <ShieldCheck className="h-7 w-7 text-primary" />
          <h1 className="font-headline text-2xl font-semibold tracking-tight">CodeGuardian</h1>
        </Link>
        
        <div className="flex items-center gap-4">
          <a href="https://github.com/FirebaseExtended/firebase-studio-prototypers" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors hidden md:block">
            <Github className="h-5 w-5" />
            <span className="sr-only">GitHub</span>
          </a>
          <Button asChild variant="default" className="font-semibold shadow-md shadow-primary/20">
            <Link href="/dashboard">Launch App</Link>
          </Button>
        </div>
      </header>
      
      <main className="flex-1 flex flex-col">
        {children}
      </main>
    </div>
  );
}

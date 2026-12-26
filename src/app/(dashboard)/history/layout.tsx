import { FirebaseClientProvider } from "@/firebase";
import { Toaster } from "@/components/ui/toaster";

export default function Archive({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      <div className="dark bg-background text-foreground min-h-screen">
        <a className="inline-block p-6" href="/">
          ← Back to code review
        </a>
        {children}
        <Toaster />
      </div>
    </FirebaseClientProvider>
  );
}

import type { ReactNode } from "react";
import AppHeader from "@/components/AppHeader";

// The header reads the session on the server, so it lives in this layout.
// The page itself (page.tsx) is a client component: CSR.
export default function MovementsLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-5xl space-y-8 px-6 py-10">{children}</main>
        </div>
    );
}
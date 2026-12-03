import AppHeader from "@/components/AppHeader";
import Dashboard from "@/components/Dashboard";

// Home page: Dashboard (RF-06).
// The header (user + sign out) is a server component; the dashboard is a client
// component that fetches /api/dashboard with TanStack Query.
export default function Home() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
            <AppHeader />
            <main className="mx-auto max-w-5xl px-6 py-10">
                <Dashboard />
            </main>
        </div>
    );
}
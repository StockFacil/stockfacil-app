import Link from "next/link";

// 404 page (RF-10): shown for unknown URLs and when a page calls notFound().
export default function NotFound() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-6 dark:bg-zinc-950">
            <div className="max-w-md space-y-4 text-center">
                <p className="text-5xl font-bold text-zinc-300 dark:text-zinc-700">404</p>
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Page not found</h1>
                <p className="text-zinc-600 dark:text-zinc-400">The page or product you are looking for does not exist.</p>
                <Link
                    href="/"
                    className="inline-block rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900"
                >
                    Go to dashboard
                </Link>
            </div>
        </div>
    );
}
import Link from "next/link";
import ThemeToggle from "@/components/layout/ThemeToggle";

// Header for public pages (/about, /catalog). It does NOT read the session,
// so it can be used inside "use cache" pages.
export default function PublicHeader() {
    return (
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
            <Link href="/catalog" className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                StockFacil
            </Link>
            <nav className="flex items-center gap-5 text-sm text-zinc-600 dark:text-zinc-400">
                <Link href="/catalog" className="hover:text-zinc-900 dark:hover:text-zinc-50">Catalog</Link>
                <Link href="/about" className="hover:text-zinc-900 dark:hover:text-zinc-50">About</Link>
                <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-50">Staff area</Link>
                <ThemeToggle />
            </nav>
        </header>
    );
}
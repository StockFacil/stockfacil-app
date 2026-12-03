import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/utils/auth";
import LogoutButton from "@/components/LogoutButton";
import MobileNav, { type NavLink } from "@/components/layout/MobileNav";
import ThemeToggle from "@/components/layout/ThemeToggle";

const links: NavLink[] = [
    { href: "/", label: "Dashboard" },
    { href: "/products", label: "Products" },
    { href: "/categories", label: "Categories" },
    { href: "/movements", label: "Movements" },
    { href: "/catalog", label: "Catalog" },
    { href: "/design-system", label: "Design system" },
    { href: "/about", label: "About" },
];

// Responsive header (mobile-first): hamburger menu below md, inline navigation from md up.
export default function AppHeader() {
    return (
        <header className="relative flex items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 py-3 sm:px-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-3 md:gap-8">
                <MobileNav links={links} />
                <Link href="/" className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                    StockFacil
                </Link>
                <nav aria-label="Main" className="hidden gap-5 text-sm md:flex">
                    {links.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
                <ThemeToggle />
                {/* Reads the session (cookies), so it must be inside <Suspense> (Cache Components) */}
                <Suspense fallback={<span className="text-sm text-zinc-500">Loading...</span>}>
                    <UserMenu />
                </Suspense>
            </div>
        </header>
    );
}

async function UserMenu() {
    const session = await getSession();
    if (!session) redirect("/login");

    return (
        <div className="flex items-center gap-3">
            <span className="hidden text-sm text-zinc-600 sm:inline dark:text-zinc-400">
                {session.name} · {session.role === "ADMIN" ? "Administrator" : "Employee"}
            </span>
            <LogoutButton />
        </div>
    );
}

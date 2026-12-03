import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/utils/auth";
import LogoutButton from "@/components/LogoutButton";

const links = [
    { href: "/", label: "Dashboard" },
    { href: "/products", label: "Products" },
    { href: "/categories", label: "Categories" },
    { href: "/movements", label: "Movements" },
    { href: "/catalog", label: "Catalog" },
    { href: "/about", label: "About" },
];

export default function AppHeader() {
    return (
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-8">
                <Link href="/" className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                    StockFacil
                </Link>
                <nav className="flex gap-5 text-sm">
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

            {/* Reads the session (cookies), so it must be inside <Suspense> (Cache Components) */}
            <Suspense fallback={<span className="text-sm text-zinc-500">Loading...</span>}>
                <UserMenu />
            </Suspense>
        </header>
    );
}

async function UserMenu() {
    const session = await getSession();
    if (!session) redirect("/login");

    return (
        <div className="flex items-center gap-4">
      <span className="text-sm text-zinc-600 dark:text-zinc-400">
        {session.name} · {session.role === "ADMIN" ? "Administrator" : "Employee"}
      </span>
            <LogoutButton />
        </div>
    );
}
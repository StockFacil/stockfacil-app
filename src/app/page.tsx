import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/utils/auth";
import LogoutButton from "@/components/LogoutButton";

// Temporary home page: shows who is signed in.
// The dashboard (RF-06) will replace the content of <main>.
//
// This project has Cache Components enabled: anything that reads runtime data
// (cookies, the session, the database) must render inside <Suspense>,
// so the static shell can be prerendered and the rest streams in.
export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">StockFacil</span>
        <Suspense fallback={<span className="text-sm text-zinc-500">Loading...</span>}>
          <UserMenu />
        </Suspense>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
          <Welcome />
        </Suspense>
      </main>
    </div>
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

async function Welcome() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Welcome, {session.name}</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">The inventory dashboard will be here.</p>
    </>
  );
}

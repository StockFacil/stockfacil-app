"use client";

import { useEffect } from "react";

// General error page (RF-10). Next.js shows it when a page throws an error.
// It must be a client component, because the "Try again" button needs reset().
export default function Error({
                                  error,
                                  reset,
                              }: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    const isNetworkError = error.message.toLowerCase().includes("fetch") || error.message.includes("connect");

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-6 dark:bg-zinc-950">
            <div className="max-w-md space-y-4 rounded-xl border border-red-200 bg-white p-8 text-center dark:border-red-900 dark:bg-zinc-900">
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Something went wrong</h1>
                <p className="text-zinc-600 dark:text-zinc-400">
                    {isNetworkError
                        ? "Could not connect, check your connection."
                        : "An unexpected error occurred. Please try again."}
                </p>
                <button
                    type="button"
                    onClick={() => reset()}
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900"
                >
                    Try again
                </button>
            </div>
        </div>
    );
}
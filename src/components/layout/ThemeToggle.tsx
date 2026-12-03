"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

// Switches between light and dark mode. The choice is saved by next-themes (localStorage).
export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // The theme is only known in the browser; render a neutral button until then.
  useEffect(() => setMounted(true), []);

  const isDark = mounted && resolvedTheme === "dark";
  const label = !mounted ? "Toggle theme" : isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={label}
      title={label}
      className="rounded-lg p-2 text-zinc-600 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
    >
      <span aria-hidden="true">{!mounted ? "◐" : isDark ? "☀️" : "🌙"}</span>
    </button>
  );
}

"use client";

import Link from "next/link";
import { useStockAlerts } from "@/hook/useStockAlerts";

/** Real-time low stock alerts shown at the top of the dashboard (WebSocket, RF-07). */
export default function StockAlertBanner() {
  const { alerts, connected, dismiss } = useStockAlerts();

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-xs text-zinc-500">
        <span
          aria-hidden="true"
          className={`inline-block h-2 w-2 rounded-full ${connected ? "bg-green-500" : "bg-zinc-400"}`}
        />
        {connected ? "Live updates on" : "Live updates off (real-time server not connected)"}
      </p>

      <div aria-live="polite" className="space-y-2">
        {alerts.map((alert) => (
          <div
            key={alert.productId}
            role="alert"
            className="flex items-start justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
          >
            <p className="text-sm">
              <strong>Low stock:</strong>{" "}
              <Link href={`/products/${alert.productId}`} className="underline">
                {alert.name} ({alert.sku})
              </Link>{" "}
              has {alert.stock} units left (minimum {alert.minStock}).
            </p>
            <button
              type="button"
              onClick={() => dismiss(alert.productId)}
              className="text-sm font-medium underline"
              aria-label={`Dismiss alert for ${alert.name}`}
            >
              Dismiss
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

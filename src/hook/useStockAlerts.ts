"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";

export interface StockAlert {
  productId: number;
  sku: string;
  name: string;
  stock: number;
  minStock: number;
  source: "movement" | "webhook";
  at: string;
}

const REALTIME_URL = process.env.NEXT_PUBLIC_REALTIME_URL || "http://localhost:4001";

/**
 * Connects to the real-time server (RF-07).
 * - "stock:updated": refreshes the dashboard, products and movements without reloading the page.
 * - "stock:low": adds an alert that the dashboard shows at the top.
 */
export function useStockAlerts() {
  const queryClient = useQueryClient();
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io(REALTIME_URL, { transports: ["websocket"], reconnectionAttempts: 5 });

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("stock:updated", () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["movements"] });
    });

    socket.on("stock:low", (alert: StockAlert) => {
      // Keep one alert per product, newest first, at most 5.
      setAlerts((current) => [alert, ...current.filter((a) => a.productId !== alert.productId)].slice(0, 5));
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("stock:updated");
      socket.off("stock:low");
      socket.disconnect();
    };
  }, [queryClient]);

  function dismiss(productId: number) {
    setAlerts((current) => current.filter((a) => a.productId !== productId));
  }

  return { alerts, connected, dismiss };
}

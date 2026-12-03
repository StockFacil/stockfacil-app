import { apiFetch } from "./client";
import type { Product } from "./products";
import type { Movement } from "./movements";

export interface DashboardData {
    totalProducts: number;
    lowStockCount: number;
    lowStockProducts: Product[];
    inventoryValue: number;
    todayMovementsCount: number;
    todayMovements: Movement[];
}

export async function getDashboard() {
    const body = await apiFetch<{ data: DashboardData }>("/api/dashboard");
    return body.data;
}
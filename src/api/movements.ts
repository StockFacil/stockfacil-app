import { apiFetch } from "./client";
import type { MovementInput } from "@/model/movement";
import type { Paginated } from "./products";

export type MovementType = "IN" | "OUT" | "ADJUSTMENT";

export interface Movement {
    id: number;
    type: MovementType;
    quantity: number;
    reason: string | null;
    createdAt: string;
    product: { id: number; sku: string; name: string; stock: number };
    user: { id: number; name: string; email: string };
}

export interface MovementFilters {
    productId?: number;
    type?: MovementType;
    page?: number;
}

export function getMovements(filters: MovementFilters = {}) {
    const params = new URLSearchParams();
    if (filters.productId) params.set("productId", String(filters.productId));
    if (filters.type) params.set("type", filters.type);
    params.set("page", String(filters.page ?? 1));

    return apiFetch<Paginated<Movement>>(`/api/movements?${params}`);
}

export async function createMovement(input: MovementInput) {
    const body = await apiFetch<{ data: Movement }>("/api/movements", {
        method: "POST",
        body: JSON.stringify(input),
    });
    return body.data;
}
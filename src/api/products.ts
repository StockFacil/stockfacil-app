import { apiFetch } from "./client";
import type { ProductInput } from "@/model/product";
import type { Category } from "./categories";

export interface Product {
    id: number;
    sku: string;
    name: string;
    description: string | null;
    price: number;
    stock: number;
    minStock: number;
    categoryId: number;
    category: Category;
}

export interface ProductFilters {
    search?: string;
    categoryId?: number | null;
    lowStock?: boolean;
    page?: number;
    limit?: number;
}

export interface Paginated<T> {
    data: T[];
    total: number;
    page: number;
    totalPages: number;
}

export function getProducts(filters: ProductFilters = {}) {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.categoryId) params.set("categoryId", String(filters.categoryId));
    if (filters.lowStock) params.set("lowStock", "true");
    params.set("page", String(filters.page ?? 1));
    params.set("limit", String(filters.limit ?? 10));

    return apiFetch<Paginated<Product>>(`/api/products?${params}`);
}

export async function getProduct(id: number) {
    const body = await apiFetch<{ data: Product }>(`/api/products/${id}`);
    return body.data;
}

export async function createProduct(input: ProductInput) {
    const body = await apiFetch<{ data: Product }>("/api/products", {
        method: "POST",
        body: JSON.stringify(input),
    });
    return body.data;
}

export async function updateProduct(id: number, input: ProductInput) {
    const body = await apiFetch<{ data: Product }>(`/api/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(input),
    });
    return body.data;
}

export async function deleteProduct(id: number) {
    await apiFetch(`/api/products/${id}`, { method: "DELETE" });
}
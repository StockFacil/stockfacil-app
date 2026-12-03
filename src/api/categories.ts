import { apiFetch } from "./client";
import type { CategoryInput } from "@/model/category";

export interface Category {
    id: number;
    name: string;
    description: string | null;
    _count?: { products: number };
}

export async function getCategories() {
    const body = await apiFetch<{ data: Category[] }>("/api/categories");
    return body.data;
}

export async function createCategory(input: CategoryInput) {
    const body = await apiFetch<{ data: Category }>("/api/categories", {
        method: "POST",
        body: JSON.stringify(input),
    });
    return body.data;
}

export async function updateCategory(id: number, input: CategoryInput) {
    const body = await apiFetch<{ data: Category }>(`/api/categories/${id}`, {
        method: "PUT",
        body: JSON.stringify(input),
    });
    return body.data;
}

export async function deleteCategory(id: number) {
    await apiFetch(`/api/categories/${id}`, { method: "DELETE" });
}
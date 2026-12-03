import { apiFetch } from "./client";

export interface PublicCatalogItem {
    id: number;
    name: string;
    category: string;
    price: number;
    inStock: boolean;
}

export async function getPublicCatalog() {
    const body = await apiFetch<{ data: PublicCatalogItem[] }>("/api/public/catalog");
    return body.data;
}
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getProducts, type ProductFilters } from "@/api/products";

export function useProducts(filters: ProductFilters) {
    return useQuery({
        // The filters are part of the key: each search/page is cached separately
        queryKey: ["products", filters],
        queryFn: () => getProducts(filters),
        // Keeps the previous page visible while the next one loads (no flicker)
        placeholderData: keepPreviousData,
    });
}
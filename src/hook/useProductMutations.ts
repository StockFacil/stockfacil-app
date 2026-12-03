import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createProduct, getProduct, updateProduct } from "@/api/products";
import type { ProductInput } from "@/model/product";

function useRefreshProducts() {
    const queryClient = useQueryClient();
    return () => {
        queryClient.invalidateQueries({ queryKey: ["products"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["categories"] });
    };
}

export function useProduct(id: number | null) {
    return useQuery({
        queryKey: ["product", id],
        queryFn: () => getProduct(id!),
        enabled: id !== null && Number.isInteger(id) && id > 0,
    });
}

export function useCreateProduct() {
    const refresh = useRefreshProducts();
    return useMutation({ mutationFn: (input: ProductInput) => createProduct(input), onSuccess: refresh });
}

export function useUpdateProduct() {
    const refresh = useRefreshProducts();
    return useMutation({
        mutationFn: ({ id, input }: { id: number; input: ProductInput }) => updateProduct(id, input),
        onSuccess: refresh,
    });
}

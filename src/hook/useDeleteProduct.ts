import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProduct } from "@/api/products";

export function useDeleteProduct() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteProduct,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        },
    });
}
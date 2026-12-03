import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCategory, updateCategory, deleteCategory } from "@/api/categories";
import type { CategoryInput } from "@/model/category";

// After any change, refresh categories and products (products show the category name)
function useRefreshCategories() {
    const queryClient = useQueryClient();
    return () => {
        queryClient.invalidateQueries({ queryKey: ["categories"] });
        queryClient.invalidateQueries({ queryKey: ["products"] });
    };
}

export function useCreateCategory() {
    const refresh = useRefreshCategories();
    return useMutation({ mutationFn: createCategory, onSuccess: refresh });
}

export function useUpdateCategory() {
    const refresh = useRefreshCategories();
    return useMutation({
        mutationFn: ({ id, input }: { id: number; input: CategoryInput }) => updateCategory(id, input),
        onSuccess: refresh,
    });
}

export function useDeleteCategory() {
    const refresh = useRefreshCategories();
    return useMutation({ mutationFn: deleteCategory, onSuccess: refresh });
}
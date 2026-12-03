import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createMovement } from "@/api/movements";

export function useCreateMovement() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createMovement,
        onSuccess: () => {
            // Stock changed, so these lists are outdated: refetch them
            queryClient.invalidateQueries({ queryKey: ["products"] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            queryClient.invalidateQueries({ queryKey: ["movements"] });
        },
    });
}
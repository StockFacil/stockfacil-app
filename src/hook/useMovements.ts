import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getMovements, type MovementFilters } from "@/api/movements";

export function useMovements(filters: MovementFilters) {
    return useQuery({
        queryKey: ["movements", filters],
        queryFn: () => getMovements(filters),
        placeholderData: keepPreviousData,
    });
}
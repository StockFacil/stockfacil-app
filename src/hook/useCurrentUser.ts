import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "@/api/auth";

export function useCurrentUser() {
    const query = useQuery({
        queryKey: ["me"],
        queryFn: getCurrentUser,
        staleTime: 5 * 60_000, // the user rarely changes: cache it for 5 minutes
    });

    return { ...query, isAdmin: query.data?.role === "ADMIN" };
}
import { apiFetch } from "./client";

export interface CurrentUser {
    id: number;
    name: string;
    email: string;
    role: "ADMIN" | "EMPLOYEE";
}

export async function getCurrentUser() {
    const body = await apiFetch<{ data: CurrentUser }>("/api/auth/me");
    return body.data;
}
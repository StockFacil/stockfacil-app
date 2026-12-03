// Shared fetch helper: every API function goes through here.
// - Network failure -> friendly message (RF-10)
// - Response with !res.ok -> throws the backend's { error } message
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
    let res: Response;
    try {
        res = await fetch(url, {
            ...init,
            headers: { "Content-Type": "application/json", ...init?.headers },
        });
    } catch {
        throw new Error("Could not connect, check your connection");
    }

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(body.error ?? "Unexpected error");
    }
    return body as T;
}
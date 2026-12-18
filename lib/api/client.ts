import { getAccessToken } from "@/lib/auth/tokenMemory";
import { refreshAccessToken } from "@/lib/auth/refresh";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Envelope<T> = { status?: boolean; message?: string | string[]; data?: T };

/** Backend errors are `{ message }`; validation errors may send an array. */
export function errorMessageFrom(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "message" in body) {
    const message = (body as Envelope<unknown>).message;
    if (Array.isArray(message)) return message.join("; ") || fallback;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

export function unwrap<T>(body: unknown): T {
  if (body && typeof body === "object" && "data" in body) {
    return (body as Envelope<T>).data as T;
  }
  return body as T;
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Send the access token (and retry once after a refresh on 401). */
  auth?: boolean;
};

/** Same-origin call through the Next.js `/api/v1` rewrite. */
export async function api<T>(path: string, { method = "GET", body, auth = true }: RequestOptions = {}): Promise<T> {
  const send = () => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const token = auth ? getAccessToken() : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetch(`/api/v1${path}`, {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };

  let res = await send();
  if (res.status === 401 && auth && (await refreshAccessToken())) {
    res = await send();
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(errorMessageFrom(json, `Request failed (${res.status})`), res.status);
  }
  return unwrap<T>(json);
}

type FormOptions = {
  method?: "POST" | "PUT" | "PATCH";
  auth?: boolean;
};

/** Multipart upload — omit Content-Type so the browser sets the boundary. */
export async function apiForm<T>(path: string, form: FormData, { method = "POST", auth = true }: FormOptions = {}): Promise<T> {
  const send = () => {
    const headers: Record<string, string> = {};
    const token = auth ? getAccessToken() : null;
    if (token) headers.Authorization = `Bearer ${token}`;
    return fetch(`/api/v1${path}`, {
      method,
      headers,
      credentials: "include",
      body: form,
    });
  };

  let res = await send();
  if (res.status === 401 && auth && (await refreshAccessToken())) {
    res = await send();
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(errorMessageFrom(json, `Request failed (${res.status})`), res.status);
  }
  return unwrap<T>(json);
}

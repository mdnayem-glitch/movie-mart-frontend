import { getToken } from "./auth-storage";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/v1/api";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown; // object (sent as JSON) or FormData (sent as multipart)
  auth?: boolean; // attach Bearer token (default true)
};

export async function api<T>(
  path: string,
  { method = "GET", body, auth = true }: Options = {},
): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  // For FormData the browser sets Content-Type (with boundary) itself
  const headers: Record<string, string> = {};
  if (!isForm) headers["Content-Type"] = "application/json";

  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isForm
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Unable to reach the server. Please try again.", 0);
  }

  const json = await res.json().catch(() => null);

  if (!res.ok || json?.success === false) {
    throw new ApiError(json?.message ?? "Something went wrong", res.status);
  }

  return json as T;
}

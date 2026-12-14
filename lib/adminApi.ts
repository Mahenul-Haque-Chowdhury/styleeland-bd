/**
 * Thin fetch wrapper for the admin panel's calls to /api/admin/*.
 *
 * The bare pattern `await res.json()` blows up with "Unexpected token '<'"
 * whenever the response is HTML instead of JSON, which happens when:
 *   - the admin session has expired and proxy.ts redirected to the login page
 *   - the route threw and Next served an HTML error page
 * This wrapper checks the status and content type first and turns those into
 * readable messages.
 */

export class AdminApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
  }
}

async function parse(res: Response): Promise<unknown> {
  const type = res.headers.get("content-type") ?? "";
  const isJson = type.includes("application/json");

  if (!isJson) {
    // Almost always the login page (auth expired) or an HTML error page.
    if (res.status === 401 || res.status === 403 || res.redirected) {
      throw new AdminApiError("Your admin session expired. Reload the page and sign in again.", res.status);
    }
    throw new AdminApiError(
      res.ok ? "The server returned an unexpected response." : `Server error (${res.status}). Please try again.`,
      res.status
    );
  }

  const data = (await res.json()) as { error?: string } | null;
  if (!res.ok) {
    throw new AdminApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export async function apiSend<T = unknown>(
  url: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return (await parse(res)) as T;
}

export const apiPost = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, "POST", body);
export const apiPatch = <T = unknown>(url: string, body?: unknown) => apiSend<T>(url, "PATCH", body);
export const apiDelete = <T = unknown>(url: string) => apiSend<T>(url, "DELETE");

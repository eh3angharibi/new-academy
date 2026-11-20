/** Browser-side JSON fetch wrapper. Throws ApiError with the server's Persian message. */

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const NETWORK_ERROR = "ارتباط با سرور برقرار نشد؛ اتصال اینترنت را بررسی کنید";
const STATUS_FALLBACK: Record<number, string> = {
  400: "درخواست نامعتبر است",
  401: "نشست شما منقضی شده است؛ دوباره وارد شوید",
  403: "شما به این بخش دسترسی ندارید",
  404: "مورد درخواستی یافت نشد",
  409: "این مورد با داده‌های موجود تداخل دارد",
  429: "تعداد درخواست‌ها بیش از حد مجاز است",
};

export async function api<T = unknown>(
  url: string,
  init: Omit<RequestInit, "body"> & { body?: unknown } = {},
): Promise<T> {
  const { body, headers, ...rest } = init;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: isForm ? headers : { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR);
  }
  const data = (await res.json().catch(() => ({}))) as {
    message?: string;
    fieldErrors?: Record<string, string>;
  };
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data.message || STATUS_FALLBACK[res.status] || "خطای سرور رخ داد",
      data.fieldErrors,
    );
  }
  return data as T;
}

export const apiGet = <T>(url: string) => api<T>(url);
export const apiPost = <T>(url: string, body?: unknown) => api<T>(url, { method: "POST", body });
export const apiPut = <T>(url: string, body?: unknown) => api<T>(url, { method: "PUT", body });
export const apiPatch = <T>(url: string, body?: unknown) => api<T>(url, { method: "PATCH", body });
export const apiDelete = <T>(url: string) => api<T>(url, { method: "DELETE" });

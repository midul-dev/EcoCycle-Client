import { authClient } from "@/lib/auth-client";
import type { ApiResponse, UploadedImage } from "@/types/admin";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(
    status: number,
    message: string,
    code?: string,
    details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function getBearerToken(): Promise<string> {
  const result = await authClient.token();
  const token = result?.data?.token;
  if (!token) {
    throw new ApiError(
      401,
      result?.error?.message ?? "Unable to acquire authentication token",
      "UNAUTHORIZED"
    );
  }
  return token;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<ApiResponse<T>> {
  const { requireAuth = true, headers, body, ...rest } = options;
  const resolvedHeaders = new Headers(headers);

  if (requireAuth) {
    const token = await getBearerToken();
    resolvedHeaders.set("Authorization", `Bearer ${token}`);
  }

  if (body && !(body instanceof FormData) && !resolvedHeaders.has("Content-Type")) {
    resolvedHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: resolvedHeaders,
    body,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
    code?: string;
    details?: unknown;
    data?: T;
    deleted?: boolean;
    deactivated?: boolean;
  };

  if (!response.ok || payload.success === false) {
    throw new ApiError(
      response.status,
      payload.message ?? `Request failed (${response.status})`,
      payload.code,
      payload.details
    );
  }

  return payload as ApiResponse<T>;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function uploadImage(
  file: File,
  folder = "categories"
): Promise<UploadedImage> {
  if (!file.type.startsWith("image/")) {
    throw new ApiError(400, "Please select a valid image file.", "INVALID_FILE_TYPE");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, "Image must be 5MB or smaller.", "LIMIT_FILE_SIZE");
  }

  const formData = new FormData();
  formData.append("image", file);
  formData.append("folder", folder);

  const res = await apiFetch<UploadedImage>("/upload", {
    method: "POST",
    body: formData,
    requireAuth: true,
  });

  return res.data;
}

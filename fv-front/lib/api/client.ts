import { ApiError, ApiResponse } from './types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

type UnauthorizedHandler = () => void;

let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler) {
  onUnauthorized = handler;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !body.success) {
    if (response.status === 401 && onUnauthorized) {
      onUnauthorized();
    }
    throw new ApiError(body.message ?? 'Request failed', response.status);
  }

  return body.data;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers ?? {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  return parseResponse<T>(response);
}

export async function apiUploadForm<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    body: formData,
    credentials: 'include',
  });

  return parseResponse<T>(response);
}

export async function fetchAvatarObjectUrl(
  cacheBust?: string | number,
): Promise<string | null> {
  const query = cacheBust != null ? `?v=${cacheBust}` : '';
  const response = await fetch(`${API_BASE_URL}/users/me/avatar${query}`, {
    credentials: 'include',
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    if (response.status === 401 && onUnauthorized) {
      onUnauthorized();
    }
    let message = 'Failed to load avatar';
    try {
      const body = (await response.json()) as ApiResponse<null>;
      message = body.message ?? message;
    } catch {
      // binary or empty body
    }
    throw new ApiError(message, response.status);
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export { API_BASE_URL };

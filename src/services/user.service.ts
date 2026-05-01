import { USERS_API_URL } from "@/lib/api";
import type { User, UserPayLoad } from "@/types/user";

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  message?: string;
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    ...init,
  });

  const text = await res.text();
  const body = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(
      body?.message ?? `HTTP ${res.status}: error en la API`
    );
  }

  // Caso 1: API con contrato { success, data }
  if (body && typeof body === "object" && "success" in body) {
    const apiBody = body as ApiResponse<T>;

    if (apiBody.success === false) {
      throw new Error(apiBody.message ?? "Operación no exitosa");
    }

    return apiBody.data as T;
  }

  // Caso 2: API devuelve directamente el dato (array u objeto)
  return body as T;
}

export const usersService = {
  async getAll(): Promise<User[]> {
    const data = await request<unknown>(USERS_API_URL);

    // Normalización defensiva
    if (Array.isArray(data)) return data;

    if (
      data &&
      typeof data === "object" &&
      "data" in data &&
      Array.isArray((data as any).data)
    ) {
      return (data as any).data;
    }

    if (
      data &&
      typeof data === "object" &&
      "users" in data &&
      Array.isArray((data as any).users)
    ) {
      return (data as any).users;
    }

    throw new Error("Formato inesperado en getAll()");
  },

  getById(id: number): Promise<User> {
    return request<User>(`${USERS_API_URL}/${id}`);
  },

  create(payload: UserPayLoad): Promise<User> {
    return request<User>(USERS_API_URL, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: number, payload: UserPayLoad): Promise<User> {
    return request<User>(`${USERS_API_URL}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  delete(id: number): Promise<void> {
    return request<void>(`${USERS_API_URL}/${id}`, {
      method: "DELETE",
    });
  },
};
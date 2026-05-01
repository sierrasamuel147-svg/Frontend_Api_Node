"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getApiErrorMessage } from "@/lib/api";
import { usersService } from "@/services/user.service";
import type { User, UserPayLoad } from "@/types/user";

type SaveResult = {
  ok: boolean;
  message: string;
};

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Protección para evitar crash si algo raro llega
  const sortedUsers = useMemo(() => {
    if (!Array.isArray(users)) return [];
    return [...users].sort((a, b) => a.id - b.id);
  }, [users]);

  const loadUsers = useCallback(async () => {
    console.log("LOAD USERS RUNNING");

    setIsLoading(true);
    setError(null);

    try {
      const data = await usersService.getAll();

      console.log("API RESPONSE:", data);
      console.log("IS ARRAY:", Array.isArray(data));

      setUsers(data);
    } catch (caughtError) {
      console.error("LOAD ERROR:", caughtError);
      setError(getApiErrorMessage(caughtError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Carga inicial limpia (sin setTimeout innecesario)
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function saveUser(payload: UserPayLoad): Promise<SaveResult> {
    setIsSaving(true);
    setError(null);
    setNotice(null);

    try {
      const savedUser = selectedUser
        ? await usersService.update(selectedUser.id, payload)
        : await usersService.create(payload);

      setUsers((currentUsers) => {
        const exists = currentUsers.some((u) => u.id === savedUser.id);

        if (!exists) {
          return [...currentUsers, savedUser];
        }

        return currentUsers.map((u) =>
          u.id === savedUser.id ? savedUser : u
        );
      });

      setSelectedUser(null);
      setNotice(
        selectedUser
          ? "Usuario actualizado."
          : "Usuario creado correctamente."
      );

      return { ok: true, message: "Guardado correctamente." };
    } catch (caughtError) {
      const message = getApiErrorMessage(caughtError);
      setError(message);
      return { ok: false, message };
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteUser(id: number) {
    const shouldDelete = window.confirm(
      "Estas seguro de que quieres eliminar este usuario?"
    );

    if (!shouldDelete) return;

    setError(null);
    setNotice(null);

    try {
      await usersService.delete(id);

      setUsers((currentUsers) =>
        currentUsers.filter((u) => u.id !== id)
      );

      if (selectedUser?.id === id) {
        setSelectedUser(null);
      }

      setNotice("Usuario eliminado.");
    } catch (caughtError) {
      setError(getApiErrorMessage(caughtError));
    }
  }

  return {
    users: sortedUsers,
    selectedUser,
    isLoading,
    isSaving,
    error,
    notice,
    loadUsers,
    saveUser,
    deleteUser,
    editUser: setSelectedUser,
    cancelEdit: () => setSelectedUser(null),
    clearNotice: () => setNotice(null),
  };
}
"use client";

import { createContext, useContext } from "react";

export interface AdminSession {
  user: { id: string; email: string; name: string; role: "admin" | "reviewer" | "viewer" };
  permissions: string[];
}

export const AdminSessionContext = createContext<AdminSession | null>(null);

export function useAdmin() {
  const session = useContext(AdminSessionContext);
  if (!session) throw new Error("useAdmin must be used inside the admin shell.");
  return { ...session, can: (p: string) => session.permissions.includes(p) };
}

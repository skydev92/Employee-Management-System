"use client";

import { useAuth } from "@/lib/auth-context";
import type { Role } from "@/lib/permissions";

export function RoleGate({
  allow,
  children,
  fallback = null,
}: {
  allow: readonly Role[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user || !allow.includes(user.role)) return fallback;
  return <>{children}</>;
}

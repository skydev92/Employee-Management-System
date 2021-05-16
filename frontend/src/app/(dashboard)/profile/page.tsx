"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProfileRedirect() {
  const { user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (user?.employeeId) router.replace(`/dashboard/employees/${user.employeeId}`);
  }, [user, router]);
  return <p className="text-sm text-muted-foreground">Opening your profile…</p>;
}

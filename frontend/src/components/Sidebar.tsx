"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import type { Role } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const items: { href: string; label: string; roles: Role[] }[] = [
  { href: "/dashboard", label: "Home", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  { href: "/dashboard/employees", label: "Employees", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  { href: "/dashboard/profile", label: "My profile", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  { href: "/dashboard/leaves", label: "My leaves", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  { href: "/dashboard/leaves/apply", label: "Apply leave", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  { href: "/dashboard/leaves/approvals", label: "Leave approvals", roles: ["HR", "MANAGER"] },
  { href: "/dashboard/payroll", label: "Payroll", roles: ["ADMIN", "HR"] },
  { href: "/dashboard/my-payslips", label: "My payslips", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  { href: "/dashboard/attendance", label: "Attendance", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  { href: "/dashboard/onboarding", label: "Onboarding", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
  {
    href: "/dashboard/onboarding/templates",
    label: "Onboarding templates",
    roles: ["ADMIN", "HR"],
  },
  { href: "/dashboard/reviews", label: "Reviews", roles: ["ADMIN", "HR", "MANAGER", "EMPLOYEE"] },
];

export function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user) return null;
  const visible = items.filter((i) => i.roles.includes(user.role));
  return (
    <aside className="flex w-56 flex-col gap-1 border-r border-border bg-card p-4">
      <div className="mb-4 text-sm font-semibold text-muted-foreground">EMS</div>
      {visible.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "rounded-md px-3 py-2 text-sm hover:bg-muted",
            pathname === item.href && "bg-muted font-medium",
          )}
        >
          {item.label}
        </Link>
      ))}
    </aside>
  );
}

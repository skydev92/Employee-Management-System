"use client";

import { AttendanceWidget } from "@/components/AttendanceWidget";
import { RoleGate } from "@/components/RoleGate";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardHome() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <AttendanceWidget />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your role</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {user.role === "ADMIN" && "Full access to employees, payroll, and audit."}
            {user.role === "HR" && "Manage people, payroll, onboarding, and leave."}
            {user.role === "MANAGER" && "View your team, approve leaves, and complete reviews."}
            {user.role === "EMPLOYEE" && "Self-service: profile, leave, attendance, payslips, onboarding, reviews."}
          </CardContent>
        </Card>
        <RoleGate allow={["HR", "MANAGER"]}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Approvals</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Visit <strong>Leave approvals</strong> for pending requests.
            </CardContent>
          </Card>
        </RoleGate>
      </div>
    </div>
  );
}

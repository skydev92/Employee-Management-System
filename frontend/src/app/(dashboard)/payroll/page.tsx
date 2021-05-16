"use client";

import { useState } from "react";
import { RoleGate } from "@/components/RoleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { toast } from "sonner";

export default function PayrollPage() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  return (
    <RoleGate allow={["ADMIN", "HR"]} fallback={<p className="p-6">Payroll is restricted to HR/Admin.</p>}>
      <div className="max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">Run payroll</h1>
        <div>
          <Label>Month (YYYY-MM)</Label>
          <Input value={month} onChange={(e) => setMonth(e.target.value)} className="mt-1 font-mono" />
        </div>
        <Button
          type="button"
          onClick={async () => {
            try {
              const { data } = await api.post("/api/payroll/run", { month });
              toast.success(`Generated ${data.count} payslips`);
            } catch {
              toast.error("Run failed");
            }
          }}
        >
          Generate payslips
        </Button>
      </div>
    </RoleGate>
  );
}

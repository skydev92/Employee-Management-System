"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@/lib/api";
import { RoleGate } from "@/components/RoleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

const schema = z.object({
  employeeCode: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  department: z.string().optional(),
  designation: z.string().optional(),
  managerId: z.string().optional(),
  dateOfJoining: z.string().min(1),
  status: z.enum(["active", "onboarding", "terminated"]).optional(),
});

type Form = z.infer<typeof schema>;

export default function NewEmployeePage() {
  const router = useRouter();
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { status: "active", dateOfJoining: new Date().toISOString().slice(0, 10) },
  });

  return (
    <RoleGate allow={["ADMIN"]} fallback={<p className="p-6">Admin only.</p>}>
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>New employee</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-3"
            onSubmit={form.handleSubmit(async (v) => {
              try {
                const { data } = await api.post("/api/employees", {
                  ...v,
                  dateOfJoining: new Date(v.dateOfJoining),
                  managerId: v.managerId || null,
                });
                toast.success("Created");
                router.push(`/dashboard/employees/${data.employee._id}`);
              } catch {
                toast.error("Failed");
              }
            })}
          >
            <div>
              <Label>Code</Label>
              <Input {...form.register("employeeCode")} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>First</Label>
                <Input {...form.register("firstName")} />
              </div>
              <div>
                <Label>Last</Label>
                <Input {...form.register("lastName")} />
              </div>
            </div>
            <div>
              <Label>Department</Label>
              <Input {...form.register("department")} />
            </div>
            <div>
              <Label>Designation</Label>
              <Input {...form.register("designation")} />
            </div>
            <div>
              <Label>Manager ID (optional)</Label>
              <Input {...form.register("managerId")} />
            </div>
            <div>
              <Label>Start date</Label>
              <Input type="date" {...form.register("dateOfJoining")} />
            </div>
            <div>
              <Label>Status</Label>
              <select
                className="flex h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                {...form.register("status")}
              >
                <option value="active">active</option>
                <option value="onboarding">onboarding</option>
                <option value="terminated">terminated</option>
              </select>
            </div>
            <Button type="submit">Create</Button>
          </form>
        </CardContent>
      </Card>
    </RoleGate>
  );
}

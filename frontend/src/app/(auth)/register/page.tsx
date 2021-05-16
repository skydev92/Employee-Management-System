"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { RoleGate } from "@/components/RoleGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { toast } from "sonner";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "HR", "MANAGER", "EMPLOYEE"]),
  employeeId: z.string().min(1),
});

type Form = z.infer<typeof schema>;

export default function RegisterPage() {
  const { loading } = useAuth();
  const router = useRouter();
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { role: "EMPLOYEE" },
  });

  if (loading) return <div className="p-8">Loading…</div>;

  return (
    <RoleGate
      allow={["ADMIN"]}
      fallback={
        <div className="p-8 text-center">
          <p>Admin only.</p>
          <Link href="/login" className="text-primary underline">
            Sign in
          </Link>
        </div>
      }
    >
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Register user</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={form.handleSubmit(async (data) => {
                try {
                  await api.post("/api/auth/register", data);
                  toast.success("User created");
                  router.push("/dashboard/employees");
                } catch {
                  toast.error("Could not register");
                }
              })}
            >
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" {...form.register("email")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" {...form.register("password")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <select
                  id="role"
                  className="flex h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                  {...form.register("role")}
                >
                  <option value="EMPLOYEE">EMPLOYEE</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="HR">HR</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee ID (Mongo _id)</Label>
                <Input id="employeeId" {...form.register("employeeId")} />
              </div>
              <Button type="submit" className="w-full">
                Create
              </Button>
              <p className="text-center text-sm">
                <Link href="/login" className="text-primary underline">
                  Back to login
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </RoleGate>
  );
}

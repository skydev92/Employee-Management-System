"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useEffect, useState } from "react";

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [phone, setPhone] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["employee", id],
    queryFn: async () => (await api.get(`/api/employees/${id}`)).data,
  });

  useEffect(() => {
    setPhone(data?.employee?.contact?.phone ?? "");
  }, [data?.employee?.contact?.phone]);

  const save = useMutation({
    mutationFn: async () => {
      await api.patch(`/api/employees/${id}`, {
        contact: { phone, emergencyContact: data?.employee?.contact?.emergencyContact ?? "" },
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["employee", id] });
      toast.success("Saved");
    },
    onError: () => toast.error("Save failed"),
  });

  if (isLoading || !data) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const e = data.employee;
  const canEditContact = user?.role === "EMPLOYEE" || user?.role === "HR" || user?.role === "ADMIN";

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">
        {e.firstName} {e.lastName}
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <strong>Code:</strong> {e.employeeCode}
          </p>
          <p>
            <strong>Dept:</strong> {e.department} · {e.designation}
          </p>
          <p>
            <strong>Status:</strong> {e.status}
          </p>
          {data.user ? (
            <p>
              <strong>Account:</strong> {data.user.email} ({data.user.role})
            </p>
          ) : null}
        </CardContent>
      </Card>
      {canEditContact ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Phone</Label>
              <Input value={phone} onChange={(ev) => setPhone(ev.target.value)} />
            </div>
            <Button type="button" onClick={() => save.mutate()} disabled={save.isPending}>
              Save contact
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

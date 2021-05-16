"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { RoleGate } from "@/components/RoleGate";

type Emp = {
  _id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  department: string;
  designation: string;
  status: string;
};

export default function EmployeesPage() {
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["employees", q],
    queryFn: async () =>
      (await api.get<{ items: Emp[] }>("/api/employees", { params: { q, limit: 50 } })).data,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Employees</h1>
        <RoleGate allow={["ADMIN"]}>
          <Button asChild>
            <Link href="/dashboard/employees/new">Add employee</Link>
          </Button>
        </RoleGate>
      </div>
      <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !data?.items?.length ? (
        <EmptyState title="No employees" description="Try another search or seed the database." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Name</th>
                <th className="p-3">Department</th>
                <th className="p-3">Status</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {data.items.map((e) => (
                <tr key={e._id} className="border-t border-border">
                  <td className="p-3 font-mono text-xs">{e.employeeCode}</td>
                  <td className="p-3">
                    {e.firstName} {e.lastName}
                  </td>
                  <td className="p-3">{e.department}</td>
                  <td className="p-3">{e.status}</td>
                  <td className="p-3">
                    <Link href={`/dashboard/employees/${e._id}`} className="text-primary underline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

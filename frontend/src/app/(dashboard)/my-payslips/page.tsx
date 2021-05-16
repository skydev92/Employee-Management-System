"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";

type Slip = { _id: string; month: string; net: number; gross: number };

export default function MyPayslipsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["payslips-me"],
    queryFn: async () => (await api.get<{ items: Slip[] }>("/api/payroll/me")).data,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">My payslips</h1>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !data?.items?.length ? (
        <EmptyState title="No payslips yet" description="Ask HR to run payroll for a month." />
      ) : (
        <ul className="space-y-2">
          {data.items.map((s) => (
            <li
              key={s._id}
              className="flex items-center justify-between rounded-lg border border-border p-4 text-sm"
            >
              <span>
                {s.month} · Net <strong>{s.net.toFixed(2)}</strong>
              </span>
              <Button type="button" variant="outline" size="sm" asChild>
                <a href={`/api/payroll/slips/${s._id}/pdf`} target="_blank" rel="noreferrer">
                  PDF
                </a>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

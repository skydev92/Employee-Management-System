"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/EmptyState";

type Row = { date: string; status: string; checkIn?: string; checkOut?: string };

export default function AttendancePage() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const { data, isLoading } = useQuery({
    queryKey: ["attendance-month", month],
    queryFn: async () => (await api.get<{ items: Row[] }>("/api/attendance/me", { params: { month } })).data,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Attendance</h1>
      <div className="max-w-xs">
        <Label>Month</Label>
        <Input className="mt-1 font-mono" value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !data?.items?.length ? (
        <EmptyState title="No rows this month" />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-2">Date</th>
                <th className="p-2">Status</th>
                <th className="p-2">In</th>
                <th className="p-2">Out</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.date} className="border-t border-border">
                  <td className="p-2 font-mono">{r.date}</td>
                  <td className="p-2">{r.status}</td>
                  <td className="p-2 text-xs text-muted-foreground">
                    {r.checkIn ? new Date(r.checkIn).toLocaleTimeString() : "—"}
                  </td>
                  <td className="p-2 text-xs text-muted-foreground">
                    {r.checkOut ? new Date(r.checkOut).toLocaleTimeString() : "—"}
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

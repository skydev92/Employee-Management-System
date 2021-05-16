"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { EmptyState } from "@/components/EmptyState";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type Leave = {
  _id: string;
  type: string;
  from: string;
  to: string;
  days: number;
  status: string;
  reason?: string;
};

export default function MyLeavesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["leaves-me"],
    queryFn: async () => (await api.get<{ items: Leave[] }>("/api/leaves/me")).data,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My leaves</h1>
        <Button asChild>
          <Link href="/dashboard/leaves/apply">Apply</Link>
        </Button>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !data?.items?.length ? (
        <EmptyState title="No leave requests yet" />
      ) : (
        <ul className="space-y-2">
          {data.items.map((l) => (
            <li key={l._id} className="rounded-lg border border-border p-4 text-sm">
              <div className="flex justify-between">
                <span className="font-medium">
                  {l.type} · {l.days} day(s)
                </span>
                <span className="text-muted-foreground">{l.status}</span>
              </div>
              <p className="text-muted-foreground">
                {new Date(l.from).toLocaleDateString()} → {new Date(l.to).toLocaleDateString()}
              </p>
              {l.status === "pending" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={async () => {
                    await api.post(`/api/leaves/${l._id}/cancel`);
                    window.location.reload();
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { RoleGate } from "@/components/RoleGate";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "sonner";

type Leave = {
  _id: string;
  days: number;
  type: string;
  reason?: string;
  employeeId: { firstName?: string; lastName?: string; employeeCode?: string } | string;
};

export default function LeaveApprovalsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["leaves-pending"],
    queryFn: async () => (await api.get<{ items: Leave[] }>("/api/leaves/pending")).data,
  });

  const decide = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "approve" | "reject" }) => {
      await api.post(`/api/leaves/${id}/decide`, { action, note: "" });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["leaves-pending"] });
      toast.success("Updated");
    },
    onError: () => toast.error("Failed"),
  });

  return (
    <RoleGate allow={["HR", "MANAGER"]} fallback={<p className="p-6">Not authorized.</p>}>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Pending approvals</h1>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !data?.items?.length ? (
          <EmptyState title="No pending leaves" />
        ) : (
          <ul className="space-y-3">
            {data.items.map((l) => {
              const emp = typeof l.employeeId === "object" ? l.employeeId : null;
              return (
                <li key={l._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-4">
                  <div className="text-sm">
                    <p className="font-medium">
                      {emp?.firstName} {emp?.lastName} ({emp?.employeeCode})
                    </p>
                    <p className="text-muted-foreground">
                      {l.type} · {l.days} day(s) {l.reason ? `· ${l.reason}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" onClick={() => decide.mutate({ id: l._id, action: "approve" })}>
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => decide.mutate({ id: l._id, action: "reject" })}
                    >
                      Reject
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </RoleGate>
  );
}

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { RoleGate } from "@/components/RoleGate";
import { toast } from "sonner";

type Task = { _id: string; title: string; status: string; dueDate: string };

export default function OnboardingPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["onboarding-me"],
    queryFn: async () => (await api.get<{ items: Task[] }>("/api/onboarding/me")).data,
  });

  const complete = useMutation({
    mutationFn: (id: string) => api.post(`/api/onboarding/tasks/${id}/complete`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["onboarding-me"] });
      toast.success("Task done");
    },
  });

  const overview = useQuery({
    queryKey: ["onboarding-overview"],
    queryFn: async () => (await api.get("/api/onboarding/overview")).data,
    enabled: user?.role === "ADMIN" || user?.role === "HR",
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Onboarding</h1>
      <div>
        <h2 className="mb-2 text-lg font-medium">My checklist</h2>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !data?.items?.length ? (
          <EmptyState title="No onboarding tasks" />
        ) : (
          <ul className="space-y-2">
            {data.items.map((t) => (
              <li key={t._id} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Due {new Date(t.dueDate).toLocaleDateString()} · {t.status}
                  </p>
                </div>
                {t.status === "pending" ? (
                  <Button type="button" size="sm" onClick={() => complete.mutate(t._id)}>
                    Complete
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <RoleGate allow={["ADMIN", "HR"]}>
        <div>
          <h2 className="mb-2 text-lg font-medium">People in onboarding</h2>
          {overview.isError ? (
            <p className="text-sm text-muted-foreground">Unable to load overview.</p>
          ) : overview.isPending ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <ul className="space-y-2">
              {(overview.data as { items?: { employee: { firstName: string; lastName: string }; progress: { done: number; total: number } }[] })?.items?.map(
                (row, i: number) => (
                  <li key={i} className="rounded-lg border border-border p-3 text-sm">
                    {row.employee.firstName} {row.employee.lastName} — {row.progress.done}/{row.progress.total}
                  </li>
                ),
              )}
            </ul>
          )}
        </div>
      </RoleGate>
    </div>
  );
}

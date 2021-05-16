"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "sonner";
import { RoleGate } from "@/components/RoleGate";

type Cycle = { _id: string; name: string; period: string };

export default function ReviewsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [cycleId, setCycleId] = useState("");

  const cycles = useQuery({
    queryKey: ["review-cycles"],
    queryFn: async () => (await api.get<{ items: Cycle[] }>("/api/reviews/cycles")).data,
  });

  const my = useQuery({
    queryKey: ["review-me", cycleId],
    enabled: !!cycleId,
    queryFn: async () => (await api.get(`/api/reviews/me`, { params: { cycleId } })).data,
  });

  const submitSelf = useMutation({
    mutationFn: async () => {
      await api.post("/api/reviews/me/submit-self", {
        cycleId,
        selfRatings: { overall: 4 },
        selfComments: "Self assessment submitted from portal.",
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["review-me", cycleId] });
      toast.success("Self review submitted");
    },
    onError: () => toast.error("Submit failed"),
  });

  const createCycle = useMutation({
    mutationFn: async () => {
      const from = new Date();
      const to = new Date();
      to.setMonth(to.getMonth() + 3);
      await api.post("/api/reviews/cycles", {
        name: `Cycle ${from.getFullYear()}`,
        period: `${from.getFullYear()}-H1`,
        openFrom: from.toISOString(),
        openTo: to.toISOString(),
      });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["review-cycles"] }),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Performance reviews</h1>
      <RoleGate allow={["ADMIN", "HR"]}>
        <div className="flex flex-wrap items-end gap-2">
          <Button type="button" variant="outline" onClick={() => createCycle.mutate()}>
            New review cycle
          </Button>
        </div>
      </RoleGate>
      <div>
        <Label>Select cycle</Label>
        <select
          className="mt-1 flex h-10 w-full max-w-md rounded-md border border-border bg-background px-3 text-sm"
          value={cycleId}
          onChange={(e) => setCycleId(e.target.value)}
        >
          <option value="">—</option>
          {cycles.data?.items?.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name} ({c.period})
            </option>
          ))}
        </select>
      </div>
      {cycleId && user?.role === "EMPLOYEE" ? (
        <div className="rounded-lg border border-border p-4">
          <p className="text-sm text-muted-foreground">
            Status: {(my.data as { review?: { status?: string } })?.review?.status ?? "none"}
          </p>
          {(my.data as { review?: { status?: string } })?.review?.status === "draft" ? (
            <Button type="button" className="mt-2" onClick={() => submitSelf.mutate()}>
              Submit self review
            </Button>
          ) : null}
        </div>
      ) : null}
      <RoleGate allow={["ADMIN", "HR", "MANAGER"]}>
        <TeamReviews cycleId={cycleId} />
      </RoleGate>
    </div>
  );
}

function TeamReviews({ cycleId }: { cycleId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["review-team", cycleId],
    enabled: !!cycleId,
    queryFn: async () => (await api.get("/api/reviews/team", { params: { cycleId } })).data,
  });

  const finalize = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/api/reviews/${id}/finalize`, { finalRating: "Meets expectations" });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["review-team", cycleId] }),
  });

  const mgrSubmit = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/api/reviews/${id}/submit-manager`, {
        managerRatings: { overall: 4 },
        managerComments: "Good collaboration.",
      });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["review-team", cycleId] }),
  });

  if (!cycleId) return null;
  const items = (data as { items?: { _id: string; status: string; employeeId?: { firstName?: string } }[] })?.items ?? [];
  return (
    <div className="space-y-2">
      <h2 className="text-lg font-medium">Team</h2>
      <ul className="space-y-2">
        {items.map((r) => (
          <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm">
            <span>
              {r.employeeId && typeof r.employeeId === "object" ? r.employeeId.firstName : "Employee"} — {r.status}
            </span>
            <div className="flex gap-2">
              {r.status === "self_submitted" ? (
                <Button type="button" size="sm" variant="outline" onClick={() => mgrSubmit.mutate(r._id)}>
                  Manager submit
                </Button>
              ) : null}
              {r.status === "manager_submitted" ? (
                <Button type="button" size="sm" onClick={() => finalize.mutate(r._id)}>
                  Finalize (HR)
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

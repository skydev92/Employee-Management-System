"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { toast } from "sonner";

type Today = { attendance: { checkIn?: string; checkOut?: string; status?: string } | null; date: string };

export function AttendanceWidget() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["attendance-today"],
    queryFn: async () => (await api.get<Today>("/api/attendance/today")).data,
  });

  const checkIn = useMutation({
    mutationFn: () => api.post("/api/attendance/check-in"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["attendance-today"] });
      toast.success("Checked in");
    },
    onError: () => toast.error("Check-in failed"),
  });

  const checkOut = useMutation({
    mutationFn: () => api.post("/api/attendance/check-out"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["attendance-today"] });
      toast.success("Checked out");
    },
    onError: () => toast.error("Check-out failed"),
  });

  if (isLoading) return <Card><CardContent className="p-4 text-sm text-muted-foreground">Loading attendance…</CardContent></Card>;

  const a = data?.attendance;
  const status = a?.status ?? "absent";
  const label =
    status === "leave"
      ? "On approved leave today"
      : a?.checkOut
        ? "Done for today"
        : a?.checkIn
          ? "Checked in — check out when leaving"
          : "Not checked in";

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Today ({data?.date})</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <div className="flex gap-2">
          {!a?.checkIn && status !== "leave" ? (
            <Button type="button" size="sm" onClick={() => checkIn.mutate()} disabled={checkIn.isPending}>
              Check in
            </Button>
          ) : null}
          {a?.checkIn && !a?.checkOut && status !== "leave" ? (
            <Button type="button" size="sm" variant="outline" onClick={() => checkOut.mutate()} disabled={checkOut.isPending}>
              Check out
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

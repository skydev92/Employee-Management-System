"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { RoleGate } from "@/components/RoleGate";

export default function OnboardingTemplatesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["onboarding-templates"],
    queryFn: async () => (await api.get<{ items: { name: string; tasks: { title: string }[] }[] }>("/api/onboarding/templates")).data,
  });

  return (
    <RoleGate allow={["ADMIN", "HR"]} fallback={<p className="p-6">HR/Admin only.</p>}>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Templates</h1>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <ul className="space-y-3">
            {data?.items?.map((t) => (
              <li key={t.name} className="rounded-lg border border-border p-4">
                <p className="font-medium">{t.name}</p>
                <ol className="mt-2 list-decimal pl-5 text-sm text-muted-foreground">
                  {t.tasks.map((x) => (
                    <li key={x.title}>{x.title}</li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        )}
      </div>
    </RoleGate>
  );
}

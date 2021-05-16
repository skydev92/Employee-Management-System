"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const schema = z.object({
  type: z.enum(["CL", "SL", "PL"]),
  from: z.string().min(1),
  to: z.string().min(1),
  reason: z.string().optional(),
});

type Form = z.infer<typeof schema>;

export default function ApplyLeavePage() {
  const router = useRouter();
  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { type: "CL" } });

  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Apply for leave</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-3"
          onSubmit={form.handleSubmit(async (v) => {
            try {
              await api.post("/api/leaves", {
                ...v,
                from: new Date(v.from),
                to: new Date(v.to),
              });
              toast.success("Submitted");
              router.push("/dashboard/leaves");
            } catch {
              toast.error("Could not apply");
            }
          })}
        >
          <div>
            <Label>Type</Label>
            <select
              className="mt-1 flex h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
              {...form.register("type")}
            >
              <option value="CL">CL</option>
              <option value="SL">SL</option>
              <option value="PL">PL</option>
            </select>
          </div>
          <div>
            <Label>From</Label>
            <Input type="date" {...form.register("from")} />
          </div>
          <div>
            <Label>To</Label>
            <Input type="date" {...form.register("to")} />
          </div>
          <div>
            <Label>Reason</Label>
            <Input {...form.register("reason")} />
          </div>
          <Button type="submit">Submit</Button>
        </form>
      </CardContent>
    </Card>
  );
}

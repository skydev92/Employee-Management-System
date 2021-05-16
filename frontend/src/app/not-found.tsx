import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8">
      <h2 className="text-lg font-semibold">Page not found</h2>
      <Button asChild>
        <Link href="/dashboard">Back home</Link>
      </Button>
    </div>
  );
}

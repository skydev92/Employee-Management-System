import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function Home() {
  const hasRefresh = (await cookies()).has("refresh");
  redirect(hasRefresh ? "/dashboard" : "/login");
}

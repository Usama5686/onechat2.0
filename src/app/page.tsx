// src/app/page.tsx
import { getUserServer } from "@/utils/supabase/getUserServer";
import { redirect } from "next/navigation";

export default async function Home() {
  const { user } = await getUserServer();
  if (!user) redirect("/login");
  redirect("/chat");
}

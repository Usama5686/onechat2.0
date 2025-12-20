// src/app/chat/layout.tsx
import DrawerLayout from "@/components/DrawerLayout";
import Sidebar from "@/components/Sidebar";
import { getUserServer } from "@/utils/supabase/getUserServer";
import { redirect } from "next/navigation";

export default async function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await getUserServer();

  if (!user) redirect("/login");

  return (
    <DrawerLayout sidebar={<Sidebar user={user} />}>{children}</DrawerLayout>
  );
}

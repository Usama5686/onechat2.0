// src/app/chat/layout.tsx

import Sidebar from "@/components/Sidebar";
import { getUserServer } from "@/utils/supabase/getUserServer";
import { redirect } from "next/navigation";

export default async function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await getUserServer();

  console.log(user);
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="max-w-[30%] w-[30%] h-screen shadow-lg py-2 px-4 space-y-4 border-r border-gray-200 bg-[#FFFFFF] relative">
        <Sidebar user={user} />
      </div>

      {/* Dynamic Right Side */}
      <div className="flex-1 bg-gray-50 ">{children}</div>
    </div>
  );
}

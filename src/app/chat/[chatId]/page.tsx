// src/app/chat/[chatId]/page.tsx

import { createClient } from "@/utils/supabase/server";
import { getUserServer } from "@/utils/supabase/getUserServer";
import { notFound } from "next/navigation";
import ChatClient from "@/components/ChatClient";

export default async function ChatDetailPage({
  params,
}: {
  params: { chatId: string };
}) {
  const { user } = await getUserServer();
  if (!user) return notFound();

  const supabase = await createClient();

  const { data: chat } = await supabase
    .from("wp_chats")
    .select("*")
    .eq("chat_id", params.chatId)
    .single();

  if (!chat) return notFound();

  const currentEmail = user.email!;
  const otherEmail =
    chat.user1_email === currentEmail ? chat.user2_email : chat.user1_email;

  // ✅ Get avatar of the other person
  const { data: otherUser } = await supabase
    .from("wp_users")
    .select("avatar_url")
    .ilike("email", otherEmail)
    .maybeSingle();

  return (
    <ChatClient
      chatId={params.chatId}
      currentEmail={currentEmail}
      otherEmail={otherEmail}
      avatarUrl={otherUser?.avatar_url || null} // ✅ add this line
    />
  );
}

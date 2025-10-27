// src/app/api/chat-list/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const email = user.email;

  // Fetch all chats where user is either participant
  const { data: chats, error: chatsError } = await supabase
    .from("wp_chats")
    .select("*")
    .or(`user1_email.ilike.${email},user2_email.ilike.${email}`)
    .order("last_message_at", { ascending: false });
  // .order("created_at", { ascending: false });

  if (chatsError) {
    console.error(chatsError);
    return NextResponse.json(
      { error: "Failed to load chats" },
      { status: 500 }
    );
  }

  // Derive other user email and fetch their avatar
  const formattedChats = await Promise.all(
    (chats || []).map(async (chat) => {
      const otherEmail =
        chat.user1_email === email ? chat.user2_email : chat.user1_email;

      // Fetch the avatar of the other user
      const { data: otherUser } = await supabase
        .from("wp_users")
        .select("avatar_url")
        .ilike("email", otherEmail)
        .maybeSingle();

      return {
        ...chat,
        otherEmail,
        otherUserExists:
          chat.user1_email === email ? !!chat.user2_id : !!chat.user1_id,
        avatar_url: otherUser?.avatar_url || null,
      };
    })
  );

  return NextResponse.json({ chats: formattedChats });
}

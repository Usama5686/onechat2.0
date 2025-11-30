// src/app/api/chat-list/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  const supabase = await createClient();

  // get logged-in user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const email = user.email;

  // ⭐ Fetch all chats using our optimized RPC function
  const { data: chats, error } = await supabase.rpc(
    "get_user_chats_with_avatars",
    {
      user_email: email,
    }
  );

  if (error) {
    console.error("Chat list error:", error);
    return NextResponse.json(
      { error: `Failed to load chats ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ chats });
}

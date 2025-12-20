// src/app/api/chats/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const body = await req.json();
    const { targetEmail } = body;

    if (!targetEmail) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    // Get current authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const currentEmail = user.email!;

    // 🕵️ Check if chat already exists (case-insensitive)
    const { data: existingChat } = await supabase
      .from("wp_chats")
      .select("*")
      .or(
        `and(user1_email.ilike.${currentEmail},user2_email.ilike.${targetEmail}),and(user1_email.ilike.${targetEmail},user2_email.ilike.${currentEmail})`
      )
      .maybeSingle();

    if (existingChat) {
      return NextResponse.json({ chat: existingChat });
    }

    // 🧩 Find if target user exists in wp_users
    const { data: targetUser } = await supabase
      .from("wp_users")
      .select("user_id, email")
      .eq("email", targetEmail)
      .maybeSingle();

    // 🧱 Create chat (with null if target user not yet registered)
    const { data: newChat, error: insertError } = await supabase
      .from("wp_chats")
      .insert([
        {
          user1_id: user.id,
          user1_email: currentEmail,
          user2_id: targetUser?.user_id ?? null,
          user2_email: targetEmail,
          last_message: null, // optional, for clarity
          last_message_at: null, // optional, for clarity
        },
      ])
      .select()
      .maybeSingle();

    if (insertError) {
      console.error(insertError);
      return NextResponse.json(
        { error: `Failed to create chat ${insertError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ chat: newChat });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

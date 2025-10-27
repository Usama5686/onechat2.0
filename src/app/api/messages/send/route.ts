// src/app/api/messages/send/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getUserServer } from "@/utils/supabase/getUserServer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { chat_id, content } = body;

    if (!chat_id || !content) {
      return NextResponse.json(
        { success: false, message: "chat_id and content required" },
        { status: 400 }
      );
    }

    const { user } = await getUserServer();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Not authenticated" },
        { status: 401 }
      );
    }

    const supabase = await createClient();

    // Ensure user exists in wp_users
    const { data: existingUser } = await supabase
      .from("wp_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingUser) {
      const { error: insertUserError } = await supabase
        .from("wp_users")
        .insert([
          {
            user_id: user.id,
            email: user.email,
            avatar_url:
              user.user_metadata.avatar_url ||
              user.user_metadata.picture ||
              null,
          },
        ]);
      if (insertUserError) throw new Error(insertUserError.message);
    }

    // Insert message
    const { error: insertError } = await supabase.from("wp_messages").insert({
      chat_id,
      sender_id: user.id,
      sender_email: user.email,
      content,
    });
    if (insertError) throw new Error(insertError.message);

    // Update chat
    const { error: updateError } = await supabase
      .from("wp_chats")
      .update({
        last_message: content,
        last_message_at: new Date().toISOString(),
      })
      .eq("chat_id", chat_id);
    if (updateError) throw new Error(updateError.message);

    // ✅ Update user last active time (safe)
    const { error: lastActiveError } = await supabase
      .from("wp_users")
      .update({ last_active_at: new Date() })
      .eq("user_id", user.id);

    if (lastActiveError) throw new Error(lastActiveError.message);

    return NextResponse.json({
      success: true,
      message: "Message sent successfully",
    });
  } catch (error: any) {
    console.error("Error sending message:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unexpected error while sending message",
      },
      { status: 500 }
    );
  }
}

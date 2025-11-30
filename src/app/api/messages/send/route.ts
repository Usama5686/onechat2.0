// src/app/api/messages/send/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getUserServer } from "@/utils/supabase/getUserServer";

export async function POST(req: Request) {
  try {
    const { chat_id, content } = await req.json();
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
    const now = new Date().toISOString();

    // 1️⃣ Ensure user exists (safe + supported)
    const { data: existingUser } = await supabase
      .from("wp_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingUser) {
      const { error: insertUserError } = await supabase
        .from("wp_users")
        .insert({
          user_id: user.id,
          email: user.email,
          avatar_url:
            user.user_metadata.avatar_url || user.user_metadata.picture || null,
        });

      if (insertUserError) throw new Error(insertUserError.message);
    }

    // 2️⃣ Insert message
    const { error: insertMsgErr } = await supabase.from("wp_messages").insert({
      chat_id,
      sender_id: user.id,
      sender_email: user.email,
      content,
    });

    if (insertMsgErr) throw new Error(insertMsgErr.message);

    // 3️⃣ Update chat latest message
    const { error: updateChatErr } = await supabase
      .from("wp_chats")
      .update({
        last_message: content,
        last_message_at: now,
      })
      .eq("chat_id", chat_id);

    if (updateChatErr) throw new Error(updateChatErr.message);

    // 4️⃣ Broadcast sidebar update
    await supabase.channel("chat-updates").send({
      type: "broadcast",
      event: "chat_updated",
      payload: { chat_id },
    });

    // 5️⃣ Update last active (do not await)
    supabase
      .from("wp_users")
      .update({ last_active_at: now })
      .eq("user_id", user.id);

    return NextResponse.json({
      success: true,
      message: "Message sent",
    });
  } catch (err: any) {
    console.error("SEND ERROR:", err);
    return NextResponse.json(
      {
        success: false,
        message: err.message || "Unexpected error",
      },
      { status: 500 }
    );
  }
}

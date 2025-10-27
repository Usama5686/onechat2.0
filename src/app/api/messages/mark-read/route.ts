// src/app/api/messages/mark-read/route.ts
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { chat_id } = await req.json();

    if (!chat_id) {
      return NextResponse.json({ error: "Missing chat_id" }, { status: 400 });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // update all messages that were sent by other users and not yet read
    const { error } = await supabase
      .from("wp_messages")
      .update({ read_at: new Date().toISOString() })
      .eq("chat_id", chat_id)
      .neq("sender_email", user.email)
      .is("read_at", null);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("❌ Mark read error:", err);
    return NextResponse.json(
      { error: err.message || "Server error" },
      { status: 500 }
    );
  }
}

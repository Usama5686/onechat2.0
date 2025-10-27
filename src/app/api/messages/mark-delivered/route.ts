// src/app/api/messages/mark-delivered/route.ts
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { chat_id } = await req.json();

    if (!chat_id) {
      return NextResponse.json({ error: "Missing chat_id" }, { status: 400 });
    }

    // get current user email
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // update all messages sent *to* this user (not sent by them)
    const { error } = await supabase
      .from("wp_messages")
      .update({ delivered_at: new Date().toISOString() })
      .eq("chat_id", chat_id)
      .neq("sender_email", user.email)
      .is("delivered_at", null);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("❌ Mark delivered error:", err);
    return NextResponse.json(
      { error: err.message || "Server error" },
      { status: 500 }
    );
  }
}

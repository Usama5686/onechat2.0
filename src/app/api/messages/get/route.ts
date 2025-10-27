// src/app/api/messages/get/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getUserServer } from "@/utils/supabase/getUserServer";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const chat_id = searchParams.get("chat_id");
    const page = Number(searchParams.get("page") || 1);
    const limit = Number(searchParams.get("limit") || 20);

    if (!chat_id) {
      return NextResponse.json({ error: "chat_id required" }, { status: 400 });
    }

    const { user } = await getUserServer();
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = await createClient();

    // fetch newest-first with offset pagination
    const { data, error } = await supabase
      .from("wp_messages")
      .select("*")
      .eq("chat_id", chat_id)
      .order("created_at", { ascending: false }) // newest first fetch
      .range((page - 1) * limit, page * limit - 1);

    if (error) {
      console.error(error);
      return NextResponse.json({ error: "DB error" }, { status: 500 });
    }

    // return sorted ASCENDING for UI
    const ascending = (data || []).reverse();

    return NextResponse.json({
      messages: ascending,
      page,
      hasMore: data.length === limit, // if full page fetched, maybe more
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Unexpected error" },
      { status: 500 }
    );
  }
}

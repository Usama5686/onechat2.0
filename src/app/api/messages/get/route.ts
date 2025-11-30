// src/app/api/messages/get/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getUserServer } from "@/utils/supabase/getUserServer";

// 🔧 FIX: normalize timestamp cursor → valid ISO8601
function normalizeCursor(ts: string | null) {
  if (!ts) return null;

  // Fix: convert "2025-10-29T15:30:02.517533 00:00"
  // →   "2025-10-29T15:30:02.517533+00:00"
  return ts.replace(" ", "+");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const chat_id = searchParams.get("chat_id");
    const before = searchParams.get("before"); // cursor
    const limit = Number(searchParams.get("limit") || 20);

    if (!chat_id) {
      return NextResponse.json({ error: "chat_id required" }, { status: 400 });
    }

    const { user } = await getUserServer();
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const supabase = await createClient();

    // ================================================
    // 🔥 CURSOR PAGINATION — FASTEST FOR CHAT APPS
    // ================================================
    let query = supabase
      .from("wp_messages")
      .select("*")
      .eq("chat_id", chat_id)
      .order("created_at", { ascending: false }) // newest first
      .limit(limit);

    if (before) {
      // Normalize incoming cursor too (safety)
      const validBefore = before.replace(" ", "+");
      query = query.lt("created_at", validBefore);
    }

    const { data, error } = await query;

    if (error) {
      console.error(error);
      return NextResponse.json(
        { error: `DB error: ${error.message}` },
        { status: 500 }
      );
    }

    // reverse so UI sees oldest → newest
    const sorted = (data || []).reverse();

    // next cursor = OLDEST message timestamp
    const rawCursor = sorted.length > 0 ? sorted[0].created_at : null;

    const nextCursor = normalizeCursor(rawCursor); // FIX

    return NextResponse.json({
      messages: sorted,
      nextCursor,
      hasMore: data.length === limit,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Unexpected error" },
      { status: 500 }
    );
  }
}

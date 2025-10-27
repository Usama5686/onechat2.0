// src/app/api/user-update-active/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getUserServer } from "@/utils/supabase/getUserServer";

export async function POST() {
  try {
    const { user, error: userError } = await getUserServer();
    if (userError) console.log("getUserServer error:", userError);
    if (!user) {
      console.log("❌ No user found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("wp_users")
      .update({ last_active_at: new Date().toISOString() })
      .eq("user_id", user.id);

    if (error) {
      console.log("❌ Supabase update error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    console.log("✅ Updated last_active_at for", user.email);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Unexpected error:", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

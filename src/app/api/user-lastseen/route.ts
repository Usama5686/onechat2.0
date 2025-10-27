// src/app/api/user-lastseen/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email");

  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("wp_users")
    .select("last_active_at")
    .ilike("email", email)
    .maybeSingle();

  if (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to fetch last seen" },
      { status: 500 }
    );
  }

  return NextResponse.json({ last_seen: data?.last_active_at || null });
}

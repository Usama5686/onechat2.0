// src/app/action.ts
"use server";

import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export async function logoutAction() {
  const supabase = await createClient();

  // ✅ Get the authenticated user from Supabase session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    // ✅ Update last_active_at directly before signout
    await supabase
      .from("wp_users")
      .update({ last_active_at: new Date().toISOString() })
      .eq("user_id", user.id);
  }

  // ✅ Now sign out
  await supabase.auth.signOut();

  // ✅ Redirect to login page
  redirect("/login");
}
